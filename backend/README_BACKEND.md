# AIIC IVP Portal — Backend Setup & Deployment Guide

## Prerequisites

- Python 3.10+
- PostgreSQL 15+ (server + client tools)
- Brevo account with API key
- Local AI model access (optional; HF model `nakas/gpttrace-ettin150-text-v5e` or clone https://github.com/houtini-ai/ai-detect)

## 1. Clone / Prepare Backend

The backend lives at:
```
/home/sakthi245/Downloads/IVP_Portal/aiic-ivp-portal/backend/
```

## 2. Install PostgreSQL (Ubuntu/Debian)

```bash
sudo apt update
sudo apt install postgresql postgresql-contrib
sudo systemctl start postgresql
sudo systemctl enable postgresql

# Create database and user
sudo -u postgres psql -c "CREATE DATABASE aiic_ivp;"
sudo -u postgres psql -c "CREATE USER postgres WITH PASSWORD 'postgres';"
sudo -u postgres psql -c "GRANT ALL PRIVILEGES ON DATABASE aiic_ivp TO postgres;"
```

## 3. Initialize Database Schema

```bash
cd /home/sakthi245/Downloads/IVP_Portal/aiic-ivp-portal/backend
psql -U postgres -d aiic_ivp -f setup.sql
```

This creates tables, indexes, and inserts 3 demo mentors + 1 demo admin.

## 4. Configure Environment

```bash
cp .env.example .env
nano .env
```

Set at minimum:
- `DATABASE_URL` — your PostgreSQL connection string
- `SECRET_KEY` — a strong random string
- `BREVO_API_KEY` — from your Brevo dashboard
- `BREVO_SENDER_EMAIL` — verified sender in Brevo
- `AI_MODEL_ID` — `nakas/gpttrace-ettin150-text-v5e` (or leave default)
- `AI_DEVICE` — `cpu` or `cuda`

## 5. Install Python Dependencies

```bash
cd /home/sakthi245/Downloads/IVP_Portal/aiic-ivp-portal/backend
python3 -m venv venv
source venv/bin/activate
pip install --upgrade pip
pip install -r requirements.txt
```

## 6. Start the Backend

```bash
chmod +x start.sh
./start.sh
```

Or manually:
```bash
source venv/bin/activate
python -m uvicorn app.main:app --host 0.0.0.0 --port 8000 --reload
```

API docs: http://localhost:8000/docs

## 7. Connect Frontend to Backend

Your existing frontend at `http://localhost:8877` currently uses `localStorage` via `js/store.js`.

To switch to the backend, update `js/store.js` to call `http://localhost:8000` endpoints instead of localStorage:

| Frontend Action | Backend Endpoint |
|-----------------|------------------|
| Register + OTP | `POST /auth/applicant/register` |
| Verify OTP | `POST /auth/applicant/verify-otp` |
| Mentor login | `POST /auth/mentor/login` |
| Admin login | `POST /auth/admin/login` |
| Submit application | `POST /applicant/applications` |
| My applications | `GET /applicant/applications` |
| Mentor queue | `GET /mentor/applications` |
| Approve application | `POST /mentor/applications/{id}/approve` |
| Return application | `POST /mentor/applications/{id}/return` |
| Admin pipeline | `GET /admin/applications` |
| Save marks | `POST /admin/applications/{id}/marks` |
| Upload document | `POST /applicant/applications/{id}/documents/{field}` |

Demo credentials (from `setup.sql`):
- Mentor: `rajesh@aiic.org`, `priya@aiic.org`, `karthik@aiic.org` / `mentor123`
- Admin: `admin@aiic.org` / `admin123`

## 7. AI Detection Setup (Optional)

The backend attempts to load `nakas/gpttrace-ettin150-text-v5e` via Hugging Face `transformers` at startup. If no GPU/cuda is available, it runs on CPU (slower but functional).

If you prefer the local repo approach:
```bash
cd /home/sakthi245/Downloads/IVP_Portal/aiic-ivp-portal/backend
git clone https://github.com/houtini-ai/ai-detect.git models/ai-detect
```
Then wire the repo's `predict` function into `app/ai_detector.py` `_load_local_repo()`.

## 8. File Storage

Uploaded documents are stored under:
```
/home/sakthi245/Downloads/IVP_Portal/aiic-ivp-portal/backend/uploads/{app_id}/{field_name}/
```

## 9. Email (Brevo)

OTP and notification emails go through Brevo. Set `BREVO_API_KEY` in `.env`. If not configured, emails are logged to console instead.

## 10. Production Notes

- Change `SECRET_KEY` to a strong random value.
- Restrict `CORS_ORIGINS` to your production frontend domain.
- Use HTTPS and a proper WSGI/ASGI server (gunicorn with uvicorn workers).
- Add rate limiting on OTP endpoints.
- Add database migrations with Alembic instead of `Base.metadata.create_all`.
