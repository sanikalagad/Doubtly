# Doubtly

A mobile-first React student doubt-solving and peer-learning platform with a FastAPI backend and PostgreSQL/Supabase database support.

## Project structure

- `frontend/` — React + Vite interface
- `backend/` — FastAPI API
- `backend/app/models/` — SQLAlchemy models
- `backend/migrations/` — Alembic migrations
- `database/` — database documentation and seed assets

## Run locally

### 1. Start the backend

```bash
cd backend
python3 -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
cp .env.example .env
python -m uvicorn app.main:app --reload
```

Backend URLs:

- API: http://127.0.0.1:8000
- Swagger: http://127.0.0.1:8000/docs
- Health: http://127.0.0.1:8000/health

Local development works with SQLite when `DATABASE_URL` is left empty. For Supabase/PostgreSQL, set `DATABASE_URL` in `backend/.env`.

Example PostgreSQL URL:

```env
DATABASE_URL=postgresql+psycopg://postgres:PASSWORD@HOST:5432/postgres
SECRET_KEY=replace-with-a-long-random-secret
```

### 2. Start the frontend

```bash
cd frontend
npm install
npm run dev
```

Open http://localhost:5173.
