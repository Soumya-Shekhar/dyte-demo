from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.config import get_settings
from app.database import Base, engine
from app.routers import auth, meetings


@asynccontextmanager
async def lifespan(_: FastAPI):
    Base.metadata.create_all(bind=engine)
    yield


app = FastAPI(title="FullStack RealtimeKit API", version="0.2.0", lifespan=lifespan)
settings = get_settings()

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origin_list,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(auth.router)
app.include_router(meetings.router)


@app.get("/health")
def health():
    return {
        "status": "ok",
        "rtk_configured": settings.rtk_configured,
        "cf_account_id": settings.cf_account_id[:8] + "..." if settings.cf_account_id else None,
        "rtk_preset_name": settings.rtk_preset_name,
        "database_url": settings.database_url.split("@")[-1],
    }
