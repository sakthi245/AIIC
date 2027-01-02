"""Pydantic schemas for AIIC IVP Portal API."""
from pydantic import BaseModel, EmailStr, Field
from typing import Optional, List, Dict, Any
from datetime import datetime
from uuid import UUID


# --- Auth / Auth responses ---
class ApplicantRegister(BaseModel):
    name: str
    institution: str
    email: EmailStr
    phone: str


class ApplicantLogin(BaseModel):
    email: EmailStr
    phone: str


class MentorLogin(BaseModel):
    email: EmailStr
    password: str


class AdminLogin(BaseModel):
    email: EmailStr
    password: str


class Token(BaseModel):
    access_token: str
    token_type: str = "bearer"
    role: str
    user_id: str
    name: str
    email: Optional[str] = None


class TokenData(BaseModel):
    email: Optional[str] = None
    role: Optional[str] = None
    user_id: Optional[str] = None


# --- OTP ---
class OTPRequest(BaseModel):
    email: EmailStr


class OTPVerify(BaseModel):
    email: EmailStr
    code: str


# --- Application create / update ---
class ApplicationCreate(BaseModel):
    name: str
    institution: str
    phone: str
    email: EmailStr
    mentor: str
    title: str
    product: str
    voucher: str
    scheme: str = "IVP (Innovation Voucher Programme)"
    sector: str
    subsector: str
    invention_type: str
    problem: str
    solution: str
    description: str
    scope: str
    need: str
    advantage: str
    impact: str
    collaboration: Optional[str] = "None"
    benefits: str
    price_advantage: str
    total_cost: int
    milestones: Optional[Dict[str, Any]] = {}
    documents: Optional[Dict[str, Any]] = {}


class ApplicationUpdate(BaseModel):
    mentor: Optional[str] = None
    status: Optional[str] = None
    ai_percentage: Optional[int] = None
    ai_verified_at: Optional[str] = None
    mentor_signature: Optional[str] = None
    mentor_notes: Optional[str] = None


# --- Marks rubric (admin) ---
class MarksSubmission(BaseModel):
    innovation: int = Field(ge=0, le=45)
    scalability: int = Field(ge=0, le=25)
    economic: int = Field(ge=0, le=20)
    inclusivity: int = Field(ge=0, le=10)


# --- Response schemas ---
class ApplicationOut(BaseModel):
    id: UUID
    name: str
    institution: str
    phone: str
    email: str
    center: str
    mentor: str
    title: str
    product: str
    voucher: str
    scheme: str
    sector: Optional[str]
    subsector: Optional[str]
    invention_type: Optional[str]
    total_cost: Optional[int]
    status: str
    ai_percentage: Optional[int]
    ai_verified_at: Optional[str]
    mentor_signature: Optional[str]
    mentor_notes: Optional[str]
    marks: Optional[Dict[str, Any]]
    submitted_at: datetime
    updated_at: Optional[datetime]

    class Config:
        from_attributes = True


class UserOut(BaseModel):
    id: UUID
    name: str
    email: str
    role: str

    class Config:
        from_attributes = True


# --- AI Content Check schemas ---
class AIContentCheckBase(BaseModel):
    layer1_ai_percentage: Optional[int] = None
    layer1_model: Optional[str] = None
    layer2_verdict: Optional[str] = None
    layer2_confidence: Optional[int] = None
    layer2_reasoning: Optional[str] = None
    final_verdict: Optional[str] = None
    final_score: Optional[int] = None
    reviewer_notes: Optional[str] = None


class AIContentCheckOut(AIContentCheckBase):
    id: UUID
    application_id: UUID
    checked_at: datetime

    class Config:
        from_attributes = True


class AIReRunRequest(BaseModel):
    force_layer2: bool = False


class AIEscalateRequest(BaseModel):
    reviewer_notes: str
    override_verdict: str  # 'PASS' or 'FLAG'
