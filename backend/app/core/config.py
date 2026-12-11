from pathlib import Path

from functools import lru_cache

from pydantic_settings import BaseSettings, SettingsConfigDict

ROOT_DIR = Path(__file__).resolve().parents[3]
ENV_FILE = ROOT_DIR / ".env"

class Settings(BaseSettings):
    APP_NAME: str = "Nexora"
    APP_ENV: str = "development"
    DEBUG: bool = True

    FRONTEND_URL: str = "http://localhost:3000"

    BACKEND_HOST: str = "0.0.0.0"
    BACKEND_PORT: int = 8000

    DATABASE_URL: str = (
        "postgresql+psycopg://nexora:change_me@localhost:5432/nexora"
    )

    JWT_SECRET_KEY: str = "development-only-change-this-secret"
    JWT_ALGORITHM: str = "HS256"
    ACCESS_TOKEN_EXPIRE_MINUTES: int = 30

    REDIS_URL: str = "redis://localhost:6379/0"

    GEMINI_API_KEY: str = ""
    GEMINI_MODEL: str = "gemini-2.5-flash"
    AI_EXTRACTION_MAX_REQUIREMENTS: int = 50

    DOCUMENT_STORAGE_PATH: str = "storage/documents"
    MAX_DOCUMENT_SIZE_MB: int = 20
    model_config = SettingsConfigDict(
        env_file=ENV_FILE,
        env_file_encoding="utf-8",
        case_sensitive=True,
        extra="ignore",
    )


@lru_cache
def get_settings() -> Settings:
    return Settings()


settings = get_settings()