import uuid

import httpx
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from app.config import Settings, get_settings
from app.database import get_db
from app.models.meeting import Meeting
from app.models.user import User
from app.schemas.meeting import JoinMeetingResponse, MeetingCreateRequest, MeetingResponse
from app.services.auth import get_current_user
from app.services.rtk_client import RtkClient

router = APIRouter(prefix="/meetings", tags=["meetings"])


def _get_rtk(settings: Settings) -> RtkClient:
    if not settings.rtk_configured:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="Cloudflare Realtime is not configured. "
            "Set CF_ACCOUNT_ID, CF_APP_ID, and CF_API_TOKEN in BE/.env",
        )
    return RtkClient(settings)


@router.post("", response_model=MeetingResponse, status_code=status.HTTP_201_CREATED)
async def create_meeting(
    body: MeetingCreateRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
    settings: Settings = Depends(get_settings),
):
    rtk = _get_rtk(settings)
    try:
        result = await rtk.create_meeting(body.title)
        dyte_meeting_id = result["data"]["id"]
    except httpx.HTTPStatusError as exc:
        raise HTTPException(status_code=exc.response.status_code, detail=exc.response.text) from exc
    finally:
        await rtk.aclose()

    meeting = Meeting(title=body.title, dyte_meeting_id=dyte_meeting_id, host_user_id=current_user.id)
    db.add(meeting)
    db.commit()
    db.refresh(meeting)
    return meeting


@router.get("/presets")
async def list_presets(settings: Settings = Depends(get_settings)):
    """List preset names — use exact name in RTK_PRESET_NAME."""
    rtk = _get_rtk(settings)
    try:
        return await rtk.list_presets()
    except httpx.HTTPStatusError as exc:
        raise HTTPException(status_code=exc.response.status_code, detail=exc.response.text) from exc
    finally:
        await rtk.aclose()


@router.get("", response_model=list[MeetingResponse])
def list_meetings(db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    return db.query(Meeting).filter(Meeting.host_user_id == current_user.id).order_by(Meeting.created_at.desc()).all()


@router.get("/{meeting_id}", response_model=MeetingResponse)
def get_meeting(
    meeting_id: str,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    meeting = db.get(Meeting, meeting_id)
    if meeting is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Meeting not found")
    return meeting


@router.post("/{meeting_id}/join", response_model=JoinMeetingResponse)
async def join_meeting(
    meeting_id: str,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
    settings: Settings = Depends(get_settings),
):
    meeting = db.get(Meeting, meeting_id)
    if meeting is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Meeting not found")

    rtk = _get_rtk(settings)
    try:
        preset = settings.rtk_preset_name
        if meeting.host_user_id != current_user.id:
            preset = "group_call_participant"

        participant_id = f"{current_user.id}-{uuid.uuid4().hex[:12]}"
        token = await rtk.add_participant(
            meeting.dyte_meeting_id,
            current_user.display_name,
            participant_id,
            preset_name=preset,
        )
    except httpx.HTTPStatusError as exc:
        raise HTTPException(status_code=exc.response.status_code, detail=exc.response.text) from exc
    finally:
        await rtk.aclose()

    return JoinMeetingResponse(auth_token=token)
