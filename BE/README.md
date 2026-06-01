# Backend (FastAPI)

## One-time setup

```powershell
cd BE
py -m venv .venv
.\.venv\Scripts\Activate.ps1
pip install -r requirements.txt
copy .env.example .env
```

Start MySQL from the [DB folder](../DB/README.md), then edit `.env` if needed.

## Run API

```powershell
cd BE
.\.venv\Scripts\Activate.ps1
uvicorn app.main:app --reload --port 8000
```

- API docs: http://localhost:8000/docs
- Health: http://localhost:8000/health

## Endpoints

| Method | Path | Description |
|--------|------|-------------|
| GET | `/health` | Status (no auth) |
| POST | `/auth/register` | Create account |
| POST | `/auth/login` | Login |
| GET | `/auth/me` | Current user (Bearer token) |
| POST | `/meetings` | Create meeting (needs Dyte keys) |
| POST | `/meetings/{id}/join` | Get Dyte auth token |
