from functools import lru_cache

from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_file=".env", env_file_encoding="utf-8", extra="ignore")

    database_url: str = "mysql+pymysql://dyte:dyte@localhost:3306/dyte_app"
    jwt_secret: str = "dev-secret-change-in-production"
    jwt_algorithm: str = "HS256"
    access_token_expire_minutes: int = 1440

    # Cloudflare Realtime (RealtimeKit) — replaces legacy Dyte settings.
    # Get these from https://dash.realtime.cloudflare.com
    cf_account_id: str = ""
    cf_app_id: str = ""
    cf_api_token: str = ""
    cf_base_url: str = "https://api.cloudflare.com/client/v4"
    rtk_preset_name: str = "group_call_host"

    cors_origins: str = "http://localhost:4200"

    @property
    def cors_origin_list(self) -> list[str]:
        return [o.strip() for o in self.cors_origins.split(",") if o.strip()]

    @property
    def rtk_configured(self) -> bool:
        return bool(self.cf_account_id and self.cf_app_id and self.cf_api_token)


@lru_cache
def get_settings() -> Settings:
    return Settings()
