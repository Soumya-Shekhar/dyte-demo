import base64
from functools import lru_cache

from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_file=".env", env_file_encoding="utf-8", extra="ignore")

    database_url: str = "mysql+pymysql://dyte:dyte@localhost:3306/dyte_app"
    jwt_secret: str = "dev-secret-change-in-production"
    jwt_algorithm: str = "HS256"
    access_token_expire_minutes: int = 1440

    dyte_org_id: str = "a39f9009-3567-4dc9-9e6c-f5a5bcc21c9a"
    dyte_api_key: str = "8847410844a761be83ff"
    dyte_api_secret: str = ""
    # Optional: paste "Basic ..." from Dyte developer portal (overrides org_id:api_key encoding)
    dyte_auth_header: str = ""
    dyte_base_url: str = "https://api.dyte.io"
    dyte_preset_name: str = "group_call_host"

    cors_origins: str = "http://localhost:4200"

    @property
    def cors_origin_list(self) -> list[str]:
        return [o.strip() for o in self.cors_origins.split(",") if o.strip()]

    @property
    def dyte_authorization_header(self) -> str | None:
        if self.dyte_auth_header.strip():
            value = self.dyte_auth_header.strip()
            return value if value.lower().startswith("basic ") else f"Basic {value}"
        if self.dyte_api_secret:
            token = base64.b64encode(f"{self.dyte_api_key}:{self.dyte_api_secret}".encode()).decode()
            return f"Basic {token}"
        if self.dyte_org_id and self.dyte_api_key:
            token = base64.b64encode(f"{self.dyte_org_id}:{self.dyte_api_key}".encode()).decode()
            return f"Basic {token}"
        return None

    @property
    def dyte_configured(self) -> bool:
        return self.dyte_authorization_header is not None


@lru_cache
def get_settings() -> Settings:
    return Settings()
