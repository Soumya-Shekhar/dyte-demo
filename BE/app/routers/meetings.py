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
from app.services.dyte_client import DyteClient

router = APIRouter(prefix="/meetings", tags=["meetings"])


def _get_dyte(settings: Settings) -> DyteClient:
    if not settings.dyte_configured:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="Dyte is not configured. Set DYTE_ORG_ID and DYTE_API_KEY in BE/.env",
        )
    return DyteClient(settings)


@router.post("", response_model=MeetingResponse, status_code=status.HTTP_201_CREATED)
async def create_meeting(
    body: MeetingCreateRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
    settings: Settings = Depends(get_settings),
):
    dyte = _get_dyte(settings)
    try:
        result = await dyte.create_meeting(body.title)
        dyte_meeting_id = result["data"]["id"]
    except httpx.HTTPStatusError as exc:
        raise HTTPException(status_code=exc.response.status_code, detail=exc.response.text) from exc
    finally:
        await dyte.aclose()

    meeting = Meeting(title=body.title, dyte_meeting_id=dyte_meeting_id, host_user_id=current_user.id)
    db.add(meeting)
    db.commit()
    db.refresh(meeting)
    return meeting


@router.get("/presets")
async def list_dyte_presets(settings: Settings = Depends(get_settings)):
    """List preset names from your Dyte org — use exact name in DYTE_PRESET_NAME."""
    dyte = _get_dyte(settings)
    try:
        return await dyte.list_presets()
    except httpx.HTTPStatusError as exc:
        raise HTTPException(status_code=exc.response.status_code, detail=exc.response.text) from exc
    finally:
        await dyte.aclose()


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

    dyte = _get_dyte(settings)
    try:
        preset = settings.dyte_preset_name
        if meeting.host_user_id != current_user.id:
            participant_preset = "group_call_participant"
            preset = participant_preset

        # Unique id per join so re-joining the same meeting does not hang on duplicate client_specific_id
        client_id = f"{current_user.id}-{uuid.uuid4().hex[:12]}"
        token = await dyte.add_participant(
            meeting.dyte_meeting_id,
            current_user.display_name,
            client_id,
            preset_name=preset,
        )
    except httpx.HTTPStatusError as exc:
        raise HTTPException(status_code=exc.response.status_code, detail=exc.response.text) from exc
    finally:
        await dyte.aclose()

    return JoinMeetingResponse(auth_token=token)
