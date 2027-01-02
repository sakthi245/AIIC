#!/bin/bash
# Start the AIIC IVP Portal backend locally
set -e

BACKEND_DIR="$(cd "$(dirname "$0")" && pwd)"
cd "$BACKEND_DIR"

echo "=== AIIC IVP Portal Backend ==="
echo "1. Checking Python virtual environment..."
if [ ! -d "venv" ]; then
    echo "Creating virtual environment..."
    python3 -m venv venv
fi
source venv/bin/activate

echo "2. Installing dependencies..."
pip install --upgrade pip
pip install -r requirements.txt

echo "3. Setting up environment..."
if [ ! -f ".env" ]; then
    cp .env.example .env
    echo "WARNING: Please edit .env with your DATABASE_URL, BREVO_API_KEY, and SECRET_KEY before first run."
fi

echo "4. Starting PostgreSQL (if not running)..."
if command -v pg_ctlcluster &> /dev/null; then
    pg_ctlcluster 15 main start 2>/dev/null || true
elif command -v service &> /dev/null; then
    service postgresql start 2>/dev/null || true
fi

echo "5. Running database schema..."
# You must create the database first: createdb aiic_ivp
# Then: psql -U postgres -d aiic_ivp -f setup.sql
echo "   Run manually: psql -U postgres -d aiic_ivp -f setup.sql"

echo "6. Starting FastAPI server on http://localhost:8000..."
python -m uvicorn app.main:app --host 0.0.0.0 --port 8000 --reload
