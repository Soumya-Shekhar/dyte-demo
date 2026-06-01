import httpx

from app.config import Settings


class RtkClient:
    """Cloudflare Realtime (RealtimeKit) HTTP client.

    API reference: https://developers.cloudflare.com/api/resources/realtime_kit/
    """

    def __init__(self, settings: Settings) -> None:
        if not settings.rtk_configured:
            raise ValueError(
                "Cloudflare Realtime is not configured — "
                "set CF_ACCOUNT_ID, CF_APP_ID, and CF_API_TOKEN in .env"
            )

        base = settings.cf_base_url.rstrip("/")
        self._prefix = f"{base}/accounts/{settings.cf_account_id}/realtime/kit/{settings.cf_app_id}"

        self._client = httpx.AsyncClient(
            headers={
                "Authorization": f"Bearer {settings.cf_api_token}",
                "Content-Type": "application/json",
            },
            timeout=30.0,
        )
        self._preset_name = settings.rtk_preset_name

    async def list_presets(self) -> dict:
        response = await self._client.get(f"{self._prefix}/presets")
        response.raise_for_status()
        return response.json()

    async def create_meeting(self, title: str) -> dict:
        response = await self._client.post(
            f"{self._prefix}/meetings", json={"title": title}
        )
        response.raise_for_status()
        return response.json()

    async def add_participant(
        self,
        meeting_id: str,
        name: str,
        custom_participant_id: str,
        preset_name: str | None = None,
    ) -> str:
        response = await self._client.post(
            f"{self._prefix}/meetings/{meeting_id}/participants",
            json={
                "name": name,
                "preset_name": preset_name or self._preset_name,
                "custom_participant_id": custom_participant_id,
            },
        )
        response.raise_for_status()
        data = response.json()
        return data["data"]["token"]

    async def aclose(self) -> None:
        await self._client.aclose()
