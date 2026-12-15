from functools import lru_cache

from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    """All settings come from environment variables or a .env file."""

    model_config = SettingsConfigDict(env_file=".env", extra="ignore")

    database_url: str = "sqlite:///./data/portfolio.db"
    secret_key: str = "change-me-in-production"
    # First admin account, created on startup if no admin exists yet.
    admin_username: str = "admin"
    admin_password: str | None = None
    # Comma separated list of origins allowed to call the public API (your site URL).
    cors_origins: str = "http://localhost:5173,http://127.0.0.1:5173"
    # Set to true when served over HTTPS (production).
    cookie_secure: bool = False
    session_hours: int = 12
    max_upload_mb: int = 5
    # Optional: forward new contact messages to this address via SMTP.
    notify_email: str | None = None
    smtp_host: str | None = None
    smtp_port: int = 587
    smtp_user: str | None = None
    smtp_password: str | None = None

    @property
    def cors_list(self) -> list[str]:
        return [o.strip() for o in self.cors_origins.split(",") if o.strip()]


@lru_cache
def get_settings() -> Settings:
    return Settings()
