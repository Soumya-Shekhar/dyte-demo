import httpx

from app.config import Settings


class DyteClient:
    def __init__(self, settings: Settings) -> None:
        auth = settings.dyte_authorization_header
        if not auth:
            raise ValueError("Dyte is not configured")

        self._client = httpx.AsyncClient(
            base_url=settings.dyte_base_url.rstrip("/"),
            headers={
                "Authorization": auth,
                "Content-Type": "application/json",
            },
            timeout=30.0,
        )
        self._preset_name = settings.dyte_preset_name

    async def list_presets(self) -> dict:
        response = await self._client.get("/v2/presets")
        response.raise_for_status()
        return response.json()

    async def create_meeting(self, title: str) -> dict:
        response = await self._client.post("/v2/meetings", json={"title": title})
        response.raise_for_status()
        return response.json()

    async def add_participant(
        self,
        meeting_id: str,
        name: str,
        client_specific_id: str,
        preset_name: str | None = None,
    ) -> str:
        response = await self._client.post(
            f"/v2/meetings/{meeting_id}/participants",
            json={
                "name": name,
                "preset_name": preset_name or self._preset_name,
                "client_specific_id": client_specific_id,
            },
        )
        response.raise_for_status()
        data = response.json()
        return data["data"]["token"]

    async def aclose(self) -> None:
        await self._client.aclose()
