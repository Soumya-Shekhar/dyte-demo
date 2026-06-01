from datetime import datetime

from pydantic import BaseModel, Field


class MeetingCreateRequest(BaseModel):
    title: str = Field(min_length=1, max_length=255)


class MeetingResponse(BaseModel):
    id: str
    title: str
    dyte_meeting_id: str
    host_user_id: str
    created_at: datetime

    model_config = {"from_attributes": True}


class JoinMeetingResponse(BaseModel):
    auth_token: str
