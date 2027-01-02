"""CRUD operations for AIIC IVP Portal."""
from sqlalchemy.orm import Session
from app.models import Applicant, Mentor, Admin, Application, OTPCode, EmailLog, AIContentCheck
from app.schemas import ApplicationCreate, ApplicationUpdate, MarksSubmission
import uuid
from datetime import datetime, timedelta, timezone
import random


# --- Applicants ---
def get_applicant_by_email(db: Session, email: str):
    return db.query(Applicant).filter(Applicant.email == email).first()


def create_applicant(db: Session, name: str, institution: str, email: str, phone: str):
    db_applicant = Applicant(
        name=name,
        institution=institution,
        email=email,
        phone=phone,
    )
    db.add(db_applicant)
    db.commit()
    db.refresh(db_applicant)
    return db_applicant


def mark_email_verified(db: Session, email: str):
    applicant = get_applicant_by_email(db, email)
    if applicant:
        applicant.email_verified = True
        db.commit()
        db.refresh(applicant)
    return applicant


# --- Mentors ---
def get_mentor_by_email(db: Session, email: str):
    return db.query(Mentor).filter(Mentor.email == email).first()


def authenticate_mentor(db: Session, email: str, password: str):
    from app.auth import verify_password
    mentor = get_mentor_by_email(db, email)
    if not mentor or not verify_password(password, mentor.password_hash):
        return None
    return mentor


# --- Admins ---
def get_admin_by_email(db: Session, email: str):
    return db.query(Admin).filter(Admin.email == email).first()


def authenticate_admin(db: Session, email: str, password: str):
    from app.auth import verify_password
    admin = get_admin_by_email(db, email)
    if not admin or not verify_password(password, admin.password_hash):
        return None
    return admin


# --- OTP ---
def create_otp_code(db: Session, email: str, code: str, ttl_minutes: int = 10):
    expires_at = datetime.now(timezone.utc) + timedelta(minutes=ttl_minutes)
    # Invalidate any existing unused codes for this email
    db.query(OTPCode).filter(OTPCode.email == email, OTPCode.used == False).update({"used": True})
    otp = OTPCode(email=email, code=code, expires_at=expires_at)
    db.add(otp)
    db.commit()
    db.refresh(otp)
    return otp


def verify_otp_code(db: Session, email: str, code: str):
    otp = (
        db.query(OTPCode)
        .filter(OTPCode.email == email, OTPCode.code == code, OTPCode.used == False)
        .order_by(OTPCode.created_at.desc())
        .first()
    )
    if not otp:
        return False
    if otp.expires_at < datetime.now(timezone.utc):
        return False
    otp.used = True
    db.commit()
    return True


# --- Applications ---
def create_application(db: Session, applicant_id: uuid.UUID, app_in: ApplicationCreate):
    db_app = Application(
        applicant_id=applicant_id,
        **app_in.model_dump(),
    )
    db.add(db_app)
    db.commit()
    db.refresh(db_app)
    return db_app


def get_application(db: Session, app_id: uuid.UUID):
    return db.query(Application).filter(Application.id == app_id).first()


def get_applications_by_applicant(db: Session, applicant_id: uuid.UUID):
    return (
        db.query(Application)
        .filter(Application.applicant_id == applicant_id)
        .order_by(Application.submitted_at.desc())
        .all()
    )


def get_all_applications(db: Session):
    return db.query(Application).order_by(Application.submitted_at.desc()).all()


def get_applications_by_mentor(db: Session, mentor_name: str):
    return (
        db.query(Application)
        .filter(Application.mentor == mentor_name)
        .order_by(Application.submitted_at.desc())
        .all()
    )


def update_application(db: Session, app_id: uuid.UUID, app_in: ApplicationUpdate):
    db_app = get_application(db, app_id)
    if not db_app:
        return None
    update_data = app_in.model_dump(exclude_unset=True)
    for field, value in update_data.items():
        setattr(db_app, field, value)
    db_app.updated_at = datetime.now(timezone.utc)
    db.commit()
    db.refresh(db_app)
    return db_app


def save_marks(db: Session, app_id: uuid.UUID, marks: MarksSubmission):
    db_app = get_application(db, app_id)
    if not db_app:
        return None
    total = marks.innovation + marks.scalability + marks.economic + marks.inclusivity
    db_app.marks = {
        "innovation": marks.innovation,
        "scalability": marks.scalability,
        "economic": marks.economic,
        "inclusivity": marks.inclusivity,
        "total": total,
    }
    db_app.status = "Evaluated by Admin"
    db_app.updated_at = datetime.now(timezone.utc)
    db.commit()
    db.refresh(db_app)
    return db_app


# --- Email log ---
def log_email(db: Session, recipient: str, subject: str, body: Optional[str] = None, status: str = "sent"):
    entry = EmailLog(recipient=recipient, subject=subject, body=body, status=status)
    db.add(entry)
    db.commit()
    db.refresh(entry)
    return entry


# --- AI Content Check ---
def create_ai_check(
    db: Session,
    application_id: uuid.UUID,
    layer1_ai_percentage: Optional[int] = None,
    layer1_model: Optional[str] = None,
    layer2_verdict: Optional[str] = None,
    layer2_confidence: Optional[int] = None,
    layer2_reasoning: Optional[str] = None,
    final_verdict: Optional[str] = None,
    final_score: Optional[int] = None,
    reviewer_notes: Optional[str] = None,
):
    check = AIContentCheck(
        application_id=application_id,
        layer1_ai_percentage=layer1_ai_percentage,
        layer1_model=layer1_model,
        layer2_verdict=layer2_verdict,
        layer2_confidence=layer2_confidence,
        layer2_reasoning=layer2_reasoning,
        final_verdict=final_verdict,
        final_score=final_score,
        reviewer_notes=reviewer_notes,
    )
    db.add(check)
    db.commit()
    db.refresh(check)
    return check


def get_ai_checks_by_application(db: Session, application_id: uuid.UUID):
    return (
        db.query(AIContentCheck)
        .filter(AIContentCheck.application_id == application_id)
        .order_by(AIContentCheck.checked_at.desc())
        .all()
    )


def get_latest_ai_check(db: Session, application_id: uuid.UUID):
    return (
        db.query(AIContentCheck)
        .filter(AIContentCheck.application_id == application_id)
        .order_by(AIContentCheck.checked_at.desc())
        .first()
    )


def update_application_ai_status(db: Session, application_id: uuid.UUID, status: str):
    app = get_application(db, application_id)
    if not app:
        return None
    app.ai_check_status = status
    db.commit()
    db.refresh(app)
    return app
