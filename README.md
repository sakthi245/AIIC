# AIIC IVP Application Portal

Innovation Voucher Programme (IVP) application portal for Arifa Innovation & Incubation Council (AIIC). Three dedicated workspaces — Applicant, Mentor, Admin — each with its own dedicated page and login flow.

## Workspaces

| Space | File | Purpose |
|-------|------|---------|
| Applicant Portal | `index.html` | Registration, OTP verification, 5-step application wizard, document upload, submission status |
| Mentor Workspace | `mentor.html` | Mentor login, assigned applications queue, inspect proposals, approve or return for revision |
| Admin Workspace | `admin.html` | Admin login, full pipeline view, 100-mark rubric scoring, AI check escalation |

## Three-Layer Application Pipeline

```
Applicant Registration
      ↓
OTP Verification (email)
      ↓
Signed In
      ↓
5-Step Application Wizard
      ↓
AI Content Detection (< 15% threshold)
      ↓
┌───────────────┬───────────────┐
│  PASS (< 15%) │  FLAG (≥ 15%) │
└───────────────┴───────────────┘
      ↓                    ↓
Pending Mentor     Flagged — High AI
Review              (resubmit required)
      ↓                    ↓
Mentor Queue      Applicant revises
      ↓                    ↓
Mentor Decision     Resubmits
      ↓                    ↓
┌──────────┬──────────┐      ↓
Approve    Return     ──────────┘
      ↓             (re-check)
Mentor Verified
      ↓
Admin Queue
      ↓
100-Mark Rubric Scoring
      ↓
┌──────────┬──────────┐
Pass (≥50)  Fail (<50)
      ↓             ↓
Approved   Evaluated
(by Admin)   (not approved)
```

## AI Content Validation

All narrative content (problem, solution, description, scope, need, advantage, impact, benefits, price advantage) is screened for AI-generated content.

- **Threshold:** strictly below 15%
- **Layer 1:** GPTtrace (`nakas/gpttrace-ettin150-text-v5e`) — primary AI probability detection on narrative text
- **Layer 2:** Qwen2.5-3B-Instruct — semantic verification placeholder (prevents false positives)
- **Outcomes:** `PASS` (below 15%), `FLAG` (15% or above), `PENDING` (no detector available)
- Flagged applications cannot proceed to mentor review until revised and resubmitted

## Evaluation Rubric (Admin, 100 Marks)

Applied only to mentor-verified applications:

| Criterion | Max Marks |
|-----------|-----------|
| Innovation | 45 |
| Scalability | 25 |
| Economic Impact | 20 |
| Inclusivity & Diversity | 10 |
| **Total** | **100** |

- Minimum passing score: **50/100**
- Scores below 50 are evaluated but not approved

## Voucher Pricing

| Voucher | Price | Purpose |
|---------|-------|---------|
| Voucher A | ₹3,00,000 | Idea to Prototype |
| Voucher B | ₹7,00,000 | Prototype to Market |

## Email Notifications (Brevo)

| Trigger | Sent To | Content |
|---------|---------|---------|
| OTP registration | Applicant | 6-digit verification code |
| Application submitted | Applicant | Confirmation + assigned mentor |
| AI content flagged | Applicant | Flag notice + resubmission link |
| Returned by mentor | Applicant | Mentor feedback + revision request |
| Approved by admin | Applicant | Approval + final score |
| Evaluated by admin | Applicant | Evaluation result + score |

Note: Mentor approval does **not** send an email. Only Admin approval triggers a notification to the applicant.

## Demo Credentials

| Role | Email | Password |
|------|-------|----------|
| Mentor | rajesh@aiic.org | mentor123 |
| Mentor | priya@aiic.org | mentor123 |
| Mentor | karthik@aiic.org | mentor123 |
| Admin | admin@aiic.org | admin123 |
| Applicant | Register via UI | OTP via email |

## Database Schema (PostgreSQL)

Six tables: `applicants`, `mentors`, `admins`, `applications`, `email_logs`, `otp_codes`, plus `ai_content_checks` for audit trail of Layer 1/Layer 2 AI verification results.

## API Endpoints (Phase 2 Backend)

| Method | Endpoint | Role |
|--------|----------|------|
| POST | `/auth/applicant/register` | Applicant |
| POST | `/auth/applicant/verify-otp` | Applicant |
| POST | `/auth/mentor/login` | Mentor |
| POST | `/auth/admin/login` | Admin |
| POST | `/applicant/applications` | Applicant |
| GET | `/applicant/applications` | Applicant |
| GET | `/mentor/applications` | Mentor |
| POST | `/mentor/applications/{id}/approve` | Mentor |
| POST | `/mentor/applications/{id}/return` | Mentor |
| GET | `/admin/applications` | Admin |
| POST | `/admin/applications/{id}/marks` | Admin |
| GET | `/ai-check/{id}` | All |
| POST | `/ai-check/re-run/{id}` | Applicant |
| POST | `/ai-check/escalate/{id}` | Admin |
| GET | `/emails` | All |

## Quick Start

**Frontend (static, no build step):**
```bash
python3 -m http.server 8877
# Visit http://localhost:8877/index.html
```

**Backend (FastAPI + PostgreSQL):**
```bash
# Create database
sudo -u postgres psql -c "CREATE DATABASE aiic_ivp;"

# Run schema
psql -U postgres -d aiic_ivp -f backend/setup.sql

# Configure environment
cp backend/.env.example backend/.env
# Add your Brevo API key and SECRET_KEY

# Install and start
cd backend
python3 -m venv venv
source venv/bin/activate
pip install -r requirements.txt
./start.sh
# API: http://localhost:8000
# Docs: http://localhost:8000/docs
```

## Project Structure

```
index.html          Applicant portal (auth + wizard + status tracker)
mentor.html         Mentor workspace
admin.html          Admin workspace
css/styles.css      Design system (navy/teal palette, no animations)
js/store.js         Shared API client + schema
js/applicant.js     Applicant registration, OTP, wizard, submit
js/mentor.js        Mentor auth, queue, approve/return
js/admin.js         Admin auth, pipeline, rubric scoring
backend/            FastAPI + PostgreSQL backend
site_logo_1769858651.png   AIIC logo
asf.webp            ASF Startup Forum logo
```

## Design Rules

- Navy (`#1a237e`) primary + Teal (`#0f766e`) accent palette
- No drop shadows, no backdrop-filter, no transition/hover animations
- Source Serif 4 headings, Inter body text
- Sign out button at furthest right top corner; Alerts button immediately left (mentor/admin)
- ASF brand block immediately left of Alerts/Sign-out
- Total Cost field accepts numbers only
- All three workspaces share consistent font sizes, gaps, and spacing