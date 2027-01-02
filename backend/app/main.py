"""FastAPI main application for AIIC IVP Portal backend."""
from fastapi import FastAPI, Depends, HTTPException, UploadFile, File, status, Body
from fastapi.middleware.cors import CORSMiddleware
from fastapi.security import OAuth2PasswordBearer
from sqlalchemy.orm import Session
from typing import List, Optional
import uuid
import shutil

from app.config import settings
from app.database import engine, Base, get_db
from app.models import Applicant, Mentor, Admin, Application, EmailLog
from app.schemas import (
    ApplicantRegister, ApplicantLogin, MentorLogin, AdminLogin,
    Token, TokenData, OTPRequest, OTPVerify,
    ApplicationCreate, ApplicationUpdate, MarksSubmission, ApplicationOut, UserOut,
    AIContentCheckOut, AIReRunRequest, AIEscalateRequest,
)
from app import crud
from app.auth import (
    verify_password, get_password_hash, create_access_token, decode_token,
    get_db_session,
)
from app.ai_detector import (
    init_ai_detector,
    detect_ai_probability,
    run_layer2_qwen_verification,
    adjudicate_ai_check,
)
from app.email_service import (
    send_otp_email,
    send_application_submitted,
    send_application_returned,
    send_application_flagged,
    send_application_approved_admin,
    send_evaluation_complete,
)
from app.file_storage import save_file, get_file_path

# Create tables
Base.metadata.create_all(bind=engine)

# Initialize AI detector at startup
init_ai_detector()

app = FastAPI(title="AIIC IVP Portal API", version="2.0.0")

# CORS
origins = [o.strip() for o in settings.CORS_ORIGINS.split(",") if o.strip()]
app.add_middleware(
    CORSMiddleware,
    allow_origins=origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

oauth2_scheme = OAuth2PasswordBearer(tokenUrl="auth/applicant/login")


# --- Auth dependency ---
async def get_current_user(token: str = Depends(oauth2_scheme), db: Session = Depends(get_db)):
    payload = decode_token(token)
    if payload is None:
        raise HTTPException(status_code=401, detail="Invalid or expired token")
    role = payload.get("role")
    user_id = payload.get("user_id")
    email = payload.get("email")

    if role == "applicant":
        user = db.query(Applicant).filter(Applicant.id == user_id).first()
    elif role == "mentor":
        user = db.query(Mentor).filter(Mentor.id == user_id).first()
    elif role == "admin":
        user = db.query(Admin).filter(Admin.id == user_id).first()
    else:
        raise HTTPException(status_code=401, detail="Invalid token role")

    if not user:
        raise HTTPException(status_code=401, detail="User not found")

    return {"id": str(user.id), "email": user.email, "role": role, "name": user.name, "db_obj": user}


async def get_current_applicant(current_user: dict = Depends(get_current_user)):
    if current_user["role"] != "applicant":
        raise HTTPException(status_code=403, detail="Insufficient permissions")
    return current_user


async def get_current_mentor(current_user: dict = Depends(get_current_user)):
    if current_user["role"] != "mentor":
        raise HTTPException(status_code=403, detail="Insufficient permissions")
    return current_user


async def get_current_admin(current_user: dict = Depends(get_current_user)):
    if current_user["role"] != "admin":
        raise HTTPException(status_code=403, detail="Insufficient permissions")
    return current_user


# ==================== AUTH ====================

@app.post("/auth/applicant/register", tags=["Auth"])
def applicant_register(reg: ApplicantRegister, db: Session = Depends(get_db)):
    existing = crud.get_applicant_by_email(db, reg.email)
    if existing:
        raise HTTPException(status_code=400, detail="Email already registered")

    applicant = crud.create_applicant(db, reg.name, reg.institution, reg.email, reg.phone)

    # Generate OTP
    code = f"{random.randint(0, 999999):06d}"
    crud.create_otp_code(db, reg.email, code)
    send_otp_email(reg.email, code, reg.name)
    crud.log_email(db, reg.email, "IVP Verification Code", f"OTP: {code}")

    return {"message": "Registration successful. OTP sent to email.", "email": reg.email}


@app.post("/auth/applicant/verify-otp", tags=["Auth"])
def applicant_verify_otp(otp: OTPVerify, db: Session = Depends(get_db)):
    if not crud.verify_otp_code(db, otp.email, otp.code):
        raise HTTPException(status_code=400, detail="Invalid or expired OTP code")

    applicant = crud.mark_email_verified(db, otp.email)
    if not applicant:
        raise HTTPException(status_code=404, detail="Applicant not found")

    token = create_access_token(
        {"sub": applicant.email, "role": "applicant", "user_id": str(applicant.id)}
    )
    return Token(
        access_token=token,
        role="applicant",
        user_id=str(applicant.id),
        name=applicant.name,
        email=applicant.email,
    )


@app.post("/auth/mentor/login", tags=["Auth"])
def mentor_login(login: MentorLogin, db: Session = Depends(get_db)):
    mentor = crud.authenticate_mentor(db, login.email, login.password)
    if not mentor:
        raise HTTPException(status_code=401, detail="Invalid mentor credentials")
    token = create_access_token(
        {"sub": mentor.email, "role": "mentor", "user_id": str(mentor.id)}
    )
    return Token(
        access_token=token,
        role="mentor",
        user_id=str(mentor.id),
        name=mentor.name,
        email=mentor.email,
    )


@app.post("/auth/admin/login", tags=["Auth"])
def admin_login(login: AdminLogin, db: Session = Depends(get_db)):
    admin = crud.authenticate_admin(db, login.email, login.password)
    if not admin:
        raise HTTPException(status_code=401, detail="Invalid admin credentials")
    token = create_access_token(
        {"sub": admin.email, "role": "admin", "user_id": str(admin.id)}
    )
    return Token(
        access_token=token,
        role="admin",
        user_id=str(admin.id),
        name=admin.name,
        email=admin.email,
    )


# ==================== APPLICANT ====================

@app.post("/applicant/applications", response_model=ApplicationOut, tags=["Applicant"])
def submit_application(
    app_in: ApplicationCreate,
    current_user: dict = Depends(get_current_applicant),
    db: Session = Depends(get_db),
):
    applicant = db.query(Applicant).filter(Applicant.id == current_user["id"]).first()
    if not applicant:
        raise HTTPException(status_code=404, detail="Applicant not found")

    # Run AI detection on narrative fields
    narrative_text = " ".join([
        app_in.problem, app_in.solution, app_in.description,
        app_in.scope, app_in.need, app_in.advantage, app_in.impact,
        app_in.benefits, app_in.price_advantage,
    ])
    ai_pct = detect_ai_probability(narrative_text)

    # Layer 2 Qwen verification (placeholder — returns unavailable until model downloaded)
    layer2_result = run_layer2_qwen_verification(narrative_text, ai_pct or 0)

    # Three-layer adjudication
    adjudication = adjudicate_ai_check(ai_pct, layer2_result)

    status = "Pending Mentor Review"
    ai_verified_at = None
    if ai_pct is not None:
        ai_verified_at = f"AI check: {ai_pct}% ({'Pass < 15%' if ai_pct < 15 else 'Flagged >= 15%'})"
        if ai_pct >= 15:
            status = "Flagged (High AI)"

    db_app = crud.create_application(db, applicant.id, app_in)
    db_app.ai_percentage = ai_pct
    db_app.ai_verified_at = ai_verified_at
    db_app.ai_check_status = adjudication["final_verdict"].lower()
    db_app.status = status
    db.commit()
    db.refresh(db_app)

    # Log AI content check
    crud.create_ai_check(
        db,
        application_id=db_app.id,
        layer1_ai_percentage=ai_pct,
        layer1_model="nakas/gpttrace-ettin150-text-v5e" if ai_pct is not None else None,
        layer2_verdict=layer2_result.get("verdict"),
        layer2_confidence=layer2_result.get("confidence"),
        layer2_reasoning=layer2_result.get("reasoning"),
        final_verdict=adjudication["final_verdict"],
        final_score=adjudication["final_score"],
        reviewer_notes=adjudication["reasoning"],
    )

    send_application_submitted(
        db_app.email, str(db_app.id), db_app.title, db_app.voucher, db_app.mentor, db_app.name
    )
    crud.log_email(db, db_app.email, f"Application Submitted: {db_app.id}", f"AI: {ai_pct}%")

    # Send AI flagged email if content exceeds threshold
    if ai_pct is not None and ai_pct >= 15:
        resubmit_link = f"{settings.CORS_ORIGINS.split(',')[0].strip()}/index.html#resubmit-{db_app.id}"
        send_application_flagged(
            db_app.email, str(db_app.id), db_app.title, ai_pct, resubmit_link, db_app.name
        )
        crud.log_email(db, db_app.email, f"Application Flagged (AI): {db_app.id}", f"AI: {ai_pct}%")

    return db_app


@app.get("/applicant/applications", response_model=List[ApplicationOut], tags=["Applicant"])
def get_my_applications(
    current_user: dict = Depends(get_current_applicant),
    db: Session = Depends(get_db),
):
    return crud.get_applications_by_applicant(db, current_user["id"])


@app.get("/applicant/applications/{app_id}", response_model=ApplicationOut, tags=["Applicant"])
def get_my_application(
    app_id: uuid.UUID,
    current_user: dict = Depends(get_current_applicant),
    db: Session = Depends(get_db),
):
    app = crud.get_application(db, app_id)
    if not app or app.applicant_id != current_user["id"]:
        raise HTTPException(status_code=404, detail="Application not found")
    return app

@app.get("/applications/{app_id}", response_model=ApplicationOut, tags=["Applications"])
def get_application_by_id(
    app_id: uuid.UUID,
    current_user: dict = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    app = crud.get_application(db, app_id)
    if not app:
        raise HTTPException(status_code=404, detail="Application not found")
    return app


# ==================== MENTOR ====================

@app.get("/mentor/applications", response_model=List[ApplicationOut], tags=["Mentor"])
def mentor_applications(
    current_user: dict = Depends(get_current_mentor),
    db: Session = Depends(get_db),
):
    mentor = db.query(Mentor).filter(Mentor.id == current_user["id"]).first()
    if not mentor:
        raise HTTPException(status_code=404, detail="Mentor not found")
    return crud.get_applications_by_mentor(db, mentor.name)


@app.post("/mentor/applications/{app_id}/approve", tags=["Mentor"])
def mentor_approve(
    app_id: uuid.UUID,
    signature: str = Body(...),
    notes: Optional[str] = Body(None),
    current_user: dict = Depends(get_current_mentor),
    db: Session = Depends(get_db),
):
    mentor = db.query(Mentor).filter(Mentor.id == current_user["id"]).first()
    app = crud.get_application(db, app_id)
    if not app:
        raise HTTPException(status_code=404, detail="Application not found")
    if app.mentor != mentor.name:
        raise HTTPException(status_code=403, detail="Not assigned to this mentor")

    app.status = "Mentor Verified"
    app.mentor_signature = signature
    app.mentor_notes = notes or ""
    db.commit()
    db.refresh(app)

    send_application_submitted(app.email, str(app.id), app.title, app.voucher, mentor.name, app.name)
    crud.log_email(db, app.email, f"Application Approved by Mentor: {app.id}", f"Mentor: {mentor.name}")
    return {"message": "Approved and forwarded to Admin", "application": app}


@app.post("/mentor/applications/{app_id}/return", tags=["Mentor"])
def mentor_return(
    app_id: uuid.UUID,
    notes: str = Body(...),
    current_user: dict = Depends(get_current_mentor),
    db: Session = Depends(get_db),
):
    mentor = db.query(Mentor).filter(Mentor.id == current_user["id"]).first()
    app = crud.get_application(db, app_id)
    if not app:
        raise HTTPException(status_code=404, detail="Application not found")
    if app.mentor != mentor.name:
        raise HTTPException(status_code=403, detail="Not assigned to this mentor")

    app.status = "Returned by Mentor"
    app.mentor_signature = mentor.name
    app.mentor_notes = notes
    db.commit()
    db.refresh(app)

    send_application_returned(app.email, str(app.id), app.title, notes, app.name)
    crud.log_email(db, app.email, f"Application Returned: {app.id}", notes)
    return {"message": "Returned for revision", "application": app}


# ==================== ADMIN ====================

@app.get("/admin/applications", response_model=List[ApplicationOut], tags=["Admin"])
def admin_applications(
    current_user: dict = Depends(get_current_admin),
    db: Session = Depends(get_db),
):
    return crud.get_all_applications(db)


@app.post("/admin/applications/{app_id}/marks", tags=["Admin"])
def admin_save_marks(
    app_id: uuid.UUID,
    marks: MarksSubmission,
    current_user: dict = Depends(get_current_admin),
    db: Session = Depends(get_db),
):
    app = crud.save_marks(db, app_id, marks)
    if not app:
        raise HTTPException(status_code=404, detail="Application not found")

    # Determine if approved or flagged based on score
    total_score = app.marks["total"]
    if total_score >= 50:
        send_application_approved_admin(
            app.email, str(app.id), app.title, total_score, app.name
        )
        crud.log_email(db, app.email, f"Application Approved by Admin: {app.id}", f"Score: {total_score}/100")
    else:
        send_evaluation_complete(
            app.email, str(app.id), app.title, total_score, app.name
        )
        crud.log_email(db, app.email, f"Application Evaluated (Not Approved): {app.id}", f"Score: {total_score}/100")

    return {"message": "Marks saved", "total": app.marks["total"]}


# ==================== AI CONTENT CHECK ====================

@app.get("/ai-check/{app_id}", response_model=List[AIContentCheckOut], tags=["AI Check"])
def get_ai_check(
    app_id: uuid.UUID,
    current_user: dict = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    app = crud.get_application(db, app_id)
    if not app:
        raise HTTPException(status_code=404, detail="Application not found")
    # Applicants can only see their own checks; mentors/admins can see all
    if current_user["role"] == "applicant" and app.applicant_id != current_user["id"]:
        raise HTTPException(status_code=403, detail="Not your application")
    return crud.get_ai_checks_by_application(db, app_id)


@app.post("/ai-check/re-run/{app_id}", tags=["AI Check"])
def re_run_ai_check(
    app_id: uuid.UUID,
    request: AIReRunRequest,
    current_user: dict = Depends(get_current_applicant),
    db: Session = Depends(get_db),
):
    app = crud.get_application(db, app_id)
    if not app:
        raise HTTPException(status_code=404, detail="Application not found")
    if app.applicant_id != current_user["id"]:
        raise HTTPException(status_code=403, detail="Not your application")

    # Re-run AI detection on current narrative fields
    narrative_text = " ".join([
        app.problem or "", app.solution or "", app.description or "",
        app.scope or "", app.need or "", app.advantage or "", app.impact or "",
        app.benefits or "", app.price_advantage or "",
    ])
    ai_pct = detect_ai_probability(narrative_text)

    layer2_result = run_layer2_qwen_verification(narrative_text, ai_pct or 0)
    adjudication = adjudicate_ai_check(ai_pct, layer2_result)

    app.ai_percentage = ai_pct
    app.ai_verified_at = f"AI check: {ai_pct}% ({'Pass < 15%' if ai_pct < 15 else 'Flagged >= 15%'})" if ai_pct is not None else None
    app.ai_check_status = adjudication["final_verdict"].lower()
    if ai_pct is not None and ai_pct >= 15:
        app.status = "Flagged (High AI)"
    else:
        app.status = "Pending Mentor Review"
    db.commit()
    db.refresh(app)

    crud.create_ai_check(
        db,
        application_id=app.id,
        layer1_ai_percentage=ai_pct,
        layer1_model="nakas/gpttrace-ettin150-text-v5e" if ai_pct is not None else None,
        layer2_verdict=layer2_result.get("verdict"),
        layer2_confidence=layer2_result.get("confidence"),
        layer2_reasoning=layer2_result.get("reasoning"),
        final_verdict=adjudication["final_verdict"],
        final_score=adjudication["final_score"],
        reviewer_notes=adjudication["reasoning"],
    )

    return {
        "message": "AI check re-run complete",
        "final_verdict": adjudication["final_verdict"],
        "ai_percentage": ai_pct,
        "reasoning": adjudication["reasoning"],
    }


@app.post("/ai-check/escalate/{app_id}", tags=["AI Check"])
def escalate_ai_check(
    app_id: uuid.UUID,
    request: AIEscalateRequest,
    current_user: dict = Depends(get_current_admin),
    db: Session = Depends(get_db),
):
    app = crud.get_application(db, app_id)
    if not app:
        raise HTTPException(status_code=404, detail="Application not found")

    override = request.override_verdict.upper()
    if override not in ("PASS", "FLAG"):
        raise HTTPException(status_code=400, detail="override_verdict must be 'PASS' or 'FLAG'")

    app.ai_check_status = override.lower()
    if override == "PASS":
        app.status = "Pending Mentor Review"
    else:
        app.status = "Flagged (High AI)"
    db.commit()
    db.refresh(app)

    crud.create_ai_check(
        db,
        application_id=app.id,
        layer1_ai_percentage=app.ai_percentage,
        layer1_model="admin-override",
        final_verdict=override,
        final_score=app.ai_percentage,
        reviewer_notes=request.reviewer_notes,
    )

    return {
        "message": f"AI check escalated — override set to {override}",
        "application_id": str(app.id),
        "ai_check_status": app.ai_check_status,
    }


# ==================== EMAILS ====================

@app.get("/emails", tags=["Emails"])
def get_emails(
    current_user: dict = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    emails = (
        db.query(EmailLog)
        .order_by(EmailLog.sent_at.desc())
        .all()
    )
    return [
        {
            "id": str(e.id),
            "to": e.recipient,
            "subject": e.subject,
            "body": e.body or "",
            "time": e.sent_at.strftime("%H:%M") if e.sent_at else "",
            "status": e.status,
        }
        for e in emails
    ]


# ==================== FILES ====================

@app.post("/applicant/applications/{app_id}/documents/{field_name}", tags=["Files"])
def upload_document(
    app_id: uuid.UUID,
    field_name: str,
    file: UploadFile = File(...),
    current_user: dict = Depends(get_current_applicant),
    db: Session = Depends(get_db),
):
    app = crud.get_application(db, app_id)
    if not app or app.applicant_id != current_user["id"]:
        raise HTTPException(status_code=404, detail="Application not found")

    contents = file.file.read()
    rel_path = save_file(contents, file.filename, str(app_id), field_name)

    docs = app.documents or {}
    docs[field_name] = rel_path
    app.documents = docs
    db.commit()

    return {"message": "File uploaded", "path": rel_path}


@app.get("/applicant/applications/{app_id}/documents/{field_name}", tags=["Files"])
def download_document(
    app_id: uuid.UUID,
    field_name: str,
    current_user: dict = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    from fastapi.responses import FileResponse
    app = crud.get_application(db, app_id)
    if not app:
        raise HTTPException(status_code=404, detail="Application not found")

    docs = app.documents or {}
    rel_path = docs.get(field_name)
    if not rel_path:
        raise HTTPException(status_code=404, detail="Document not found")

    abs_path = save_file.get_file_path(rel_path) if hasattr(save_file, "get_file_path") else None
    from app.file_storage import get_file_path as gfp
    abs_path = gfp(rel_path)
    if not abs_path or not os.path.exists(abs_path):
        raise HTTPException(status_code=404, detail="File not found on disk")

    return FileResponse(abs_path, filename=os.path.basename(abs_path))

import os  # noqa: E402
import random  # noqa: E402
