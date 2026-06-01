# FullStack — Cloudflare Realtime (RealtimeKit) video calling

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

## Cloudflare Realtime setup

Get your credentials from https://dash.realtime.cloudflare.com and add to `BE/.env`:

```
CF_ACCOUNT_ID=your_cloudflare_account_id
CF_APP_ID=your_rtk_app_id
CF_API_TOKEN=your_cloudflare_api_token
RTK_PRESET_NAME=group_call_host
```

Then use `/meetings` endpoints from the API docs.
