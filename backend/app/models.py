"""SQLAlchemy ORM models for AIIC IVP Portal."""
from sqlalchemy import Column, String, Text, Integer, Boolean, DateTime, JSON, ForeignKey, func
from sqlalchemy.dialects.postgresql import UUID
from sqlalchemy.orm import relationship
import uuid
from app.database import Base


class Applicant(Base):
    __tablename__ = "applicants"

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    name = Column(String(255), nullable=False)
    institution = Column(String(255), nullable=False)
    email = Column(String(255), unique=True, nullable=False, index=True)
    phone = Column(String(50), nullable=False)
    password_hash = Column(String(255))
    email_verified = Column(Boolean, default=False)
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    updated_at = Column(DateTime(timezone=True), onupdate=func.now())

    applications = relationship("Application", back_populates="applicant")


class Mentor(Base):
    __tablename__ = "mentors"

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    name = Column(String(255), nullable=False)
    email = Column(String(255), unique=True, nullable=False, index=True)
    password_hash = Column(String(255), nullable=False)
    specialty = Column(String(100))
    is_active = Column(Boolean, default=True)
    created_at = Column(DateTime(timezone=True), server_default=func.now())


class Admin(Base):
    __tablename__ = "admins"

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    name = Column(String(255), nullable=False)
    email = Column(String(255), unique=True, nullable=False, index=True)
    password_hash = Column(String(255), nullable=False)
    is_active = Column(Boolean, default=True)
    created_at = Column(DateTime(timezone=True), server_default=func.now())


class Application(Base):
    __tablename__ = "applications"

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    applicant_id = Column(UUID(as_uuid=True), ForeignKey("applicants.id", ondelete="CASCADE"), index=True)
    name = Column(String(255), nullable=False)
    institution = Column(String(255), nullable=False)
    phone = Column(String(50), nullable=False)
    email = Column(String(255), nullable=False, index=True)
    center = Column(String(255), default="Arifa Innovation & Incubation Council")
    mentor = Column(String(100), nullable=False, index=True)
    title = Column(String(255), nullable=False)
    product = Column(String(255), nullable=False)
    voucher = Column(String(50), nullable=False)
    scheme = Column(String(100), default="IVP (Innovation Voucher Programme)")
    sector = Column(String(255))
    subsector = Column(String(255))
    invention_type = Column(String(100))
    problem = Column(Text)
    solution = Column(Text)
    description = Column(Text)
    scope = Column(Text)
    need = Column(Text)
    advantage = Column(Text)
    impact = Column(Text)
    collaboration = Column(Text)
    benefits = Column(Text)
    price_advantage = Column(Text)
    total_cost = Column(Integer)
    milestones = Column(JSON, default={})
    documents = Column(JSON, default={})
    status = Column(String(50), default="Pending Mentor Review", index=True)
    ai_percentage = Column(Integer, nullable=True)
    ai_verified_at = Column(String(255), nullable=True)
    ai_check_status = Column(String(20), default="pending")  # pending / pass / flag / escalated
    mentor_signature = Column(String(255), nullable=True)
    mentor_notes = Column(Text, nullable=True)
    marks = Column(JSON, default={})
    submitted_at = Column(DateTime(timezone=True), server_default=func.now())
    updated_at = Column(DateTime(timezone=True), onupdate=func.now())

    applicant = relationship("Applicant", back_populates="applications")
    ai_checks = relationship("AIContentCheck", back_populates="application", cascade="all, delete-orphan")


class AIContentCheck(Base):
    __tablename__ = "ai_content_checks"

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    application_id = Column(UUID(as_uuid=True), ForeignKey("applications.id", ondelete="CASCADE"), index=True)
    layer1_ai_percentage = Column(Integer, nullable=True)
    layer1_model = Column(String(100), nullable=True)
    layer2_verdict = Column(String(20), nullable=True)  # 'AI' / 'Human' / null
    layer2_confidence = Column(Integer, nullable=True)  # 0-100
    layer2_reasoning = Column(Text, nullable=True)
    final_verdict = Column(String(20), nullable=True)  # 'PASS' / 'FLAG' / 'PENDING' / 'ESCALATED'
    final_score = Column(Integer, nullable=True)  # Weighted 0-100
    checked_at = Column(DateTime(timezone=True), server_default=func.now())
    reviewer_notes = Column(Text, nullable=True)

    application = relationship("Application", back_populates="ai_checks")


class EmailLog(Base):
    __tablename__ = "email_logs"

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    recipient = Column(String(255), nullable=False)
    subject = Column(String(255), nullable=False)
    body = Column(Text, nullable=True)
    status = Column(String(50), default="sent")
    sent_at = Column(DateTime(timezone=True), server_default=func.now())


class OTPCode(Base):
    __tablename__ = "otp_codes"

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    email = Column(String(255), nullable=False, index=True)
    code = Column(String(6), nullable=False)
    expires_at = Column(DateTime(timezone=True), nullable=False)
    used = Column(Boolean, default=False)
    created_at = Column(DateTime(timezone=True), server_default=func.now())
