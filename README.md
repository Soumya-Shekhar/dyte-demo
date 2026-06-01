# FullStack — Dyte video calling

| Folder | Purpose |
|--------|---------|
| **FE** | Angular frontend |
| **BE** | FastAPI backend (Python venv in `BE/.venv`) |
| **DB** | MySQL via Docker Compose |

## Quick demo (3 terminals)

### 1. Database (optional for first demo)

**Without Docker:** BE uses SQLite (`BE/dyte_app.db`) by default — skip this step.

**With Docker:**

```powershell
cd DB
docker compose up -d
```

Then set `DATABASE_URL=mysql+pymysql://dyte:dyte@localhost:3306/dyte_app` in `BE/.env`.

### 2. Backend

```powershell
cd BE
py -m venv .venv
.\.venv\Scripts\Activate.ps1
pip install -r requirements.txt
uvicorn app.main:app --reload --port 8000
```

Open http://localhost:8000/docs

### 3. Frontend

```powershell
cd FE
npm install
npm start
```

Open http://localhost:4200 — click **Check /health**, then **Register** / **Login**.

## Dyte video (later)

Add your keys to `BE/.env`:

```
DYTE_API_KEY=...
DYTE_API_SECRET=...
DYTE_PRESET_NAME=your_preset_from_dev.dyte.io
```

Then use `/meetings` endpoints from the API docs.
# dyte-demo
