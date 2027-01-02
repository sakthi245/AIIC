-- AIIC IVP Portal — PostgreSQL Schema (Phase 2)
-- Run: psql -U postgres -d aiic_ivp -f setup.sql

-- Enable extensions
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- Applicants (students / entrepreneurs)
CREATE TABLE IF NOT EXISTS applicants (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    name VARCHAR(255) NOT NULL,
    institution VARCHAR(255) NOT NULL,
    email VARCHAR(255) UNIQUE NOT NULL,
    phone VARCHAR(50) NOT NULL,
    password_hash VARCHAR(255),
    email_verified BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Mentors
CREATE TABLE IF NOT EXISTS mentors (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    name VARCHAR(255) NOT NULL,
    email VARCHAR(255) UNIQUE NOT NULL,
    password_hash VARCHAR(255) NOT NULL,
    specialty VARCHAR(100),
    is_active BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Admins
CREATE TABLE IF NOT EXISTS admins (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    name VARCHAR(255) NOT NULL,
    email VARCHAR(255) UNIQUE NOT NULL,
    password_hash VARCHAR(255) NOT NULL,
    is_active BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- IVP Applications
CREATE TABLE IF NOT EXISTS applications (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    applicant_id UUID REFERENCES applicants(id) ON DELETE CASCADE,
    name VARCHAR(255) NOT NULL,
    institution VARCHAR(255) NOT NULL,
    phone VARCHAR(50) NOT NULL,
    email VARCHAR(255) NOT NULL,
    center VARCHAR(255) DEFAULT 'Arifa Innovation & Incubation Council',
    mentor VARCHAR(100) NOT NULL,
    title VARCHAR(255) NOT NULL,
    product VARCHAR(255) NOT NULL,
    voucher VARCHAR(50) NOT NULL,
    scheme VARCHAR(100) DEFAULT 'IVP (Innovation Voucher Programme)',
    sector VARCHAR(255),
    subsector VARCHAR(255),
    invention_type VARCHAR(100),
    problem TEXT,
    solution TEXT,
    description TEXT,
    scope TEXT,
    need TEXT,
    advantage TEXT,
    impact TEXT,
    collaboration TEXT,
    benefits TEXT,
    price_advantage TEXT,
    total_cost INTEGER,
    milestones JSONB DEFAULT '{}',
    documents JSONB DEFAULT '{}',
    status VARCHAR(50) DEFAULT 'Pending Mentor Review',
    ai_percentage INTEGER,
    ai_verified_at VARCHAR(255),
    mentor_signature VARCHAR(255),
    mentor_notes TEXT,
    marks JSONB DEFAULT '{}',
    submitted_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Email / OTP log
CREATE TABLE IF NOT EXISTS email_logs (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    recipient VARCHAR(255) NOT NULL,
    subject VARCHAR(255) NOT NULL,
    body TEXT,
    status VARCHAR(50) DEFAULT 'sent',
    sent_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- OTP verification codes (short-lived)
CREATE TABLE IF NOT EXISTS otp_codes (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    email VARCHAR(255) NOT NULL,
    code VARCHAR(6) NOT NULL,
    expires_at TIMESTAMP WITH TIME ZONE NOT NULL,
    used BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Indexes
CREATE INDEX IF NOT EXISTS idx_applications_email ON applications(email);
CREATE INDEX IF NOT EXISTS idx_applications_status ON applications(status);
CREATE INDEX IF NOT EXISTS idx_applications_mentor ON applications(mentor);
CREATE INDEX IF NOT EXISTS idx_applications_applicant_id ON applications(applicant_id);
CREATE INDEX IF NOT EXISTS idx_otp_email ON otp_codes(email);
CREATE INDEX IF NOT EXISTS idx_otp_expires ON otp_codes(expires_at);

-- Insert demo mentors
INSERT INTO mentors (name, email, password_hash, specialty) VALUES
    ('Dr. Rajesh (Tech & AI)', 'rajesh@aiic.org', '$2b$12$K6vX4FJ4X6vX4FJ4X6vX4O', 'Tech & AI'),
    ('Ms. Priya (Agri & Biotech)', 'priya@aiic.org', '$2b$12$K6vX4FJ4X6vX4FJ4X6vX4O', 'Agri & Biotech'),
    ('Mr. Karthik (Hardware & IoT)', 'karthik@aiic.org', '$2b$12$K6vX4FJ4X6vX4FJ4X6vX4O', 'Hardware & IoT')
ON CONFLICT (email) DO NOTHING;

-- Insert demo admin
INSERT INTO admins (name, email, password_hash) VALUES
    ('AIIC Evaluation Admin', 'admin@aiic.org', '$2b$12$K6vX4FJ4X6vX4FJ4X6vX4O')
ON CONFLICT (email) DO NOTHING;

-- Add ai_check_status column to applications (for existing databases)
ALTER TABLE applications ADD COLUMN IF NOT EXISTS ai_check_status VARCHAR(20) DEFAULT 'pending';

-- AI content check log table (Layer 1 + Layer 2 results)
CREATE TABLE IF NOT EXISTS ai_content_checks (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    application_id UUID REFERENCES applications(id) ON DELETE CASCADE,
    layer1_ai_percentage INTEGER,
    layer1_model TEXT,
    layer2_verdict TEXT,
    layer2_confidence INTEGER,
    layer2_reasoning TEXT,
    final_verdict TEXT,
    final_score INTEGER,
    checked_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    reviewer_notes TEXT
);
CREATE INDEX IF NOT EXISTS idx_ai_checks_app ON ai_content_checks(application_id);
