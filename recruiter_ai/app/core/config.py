from pydantic_settings import BaseSettings
from pydantic import field_validator
from functools import lru_cache


class Settings(BaseSettings):
    # App
    app_name: str = "Recruiter AI"
    app_env: str = "development"
    secret_key: str = "change-me"
    allowed_origins: str = "http://localhost:3000,http://localhost:8000"

    # Database
    database_url: str = "postgresql+asyncpg://postgres:password@localhost:5432/recruiter_ai"
    sync_database_url: str = "postgresql+psycopg2://postgres:password@localhost:5432/recruiter_ai"

    # Anthropic
    google_api_key: str
    gemini_model: str = "gemini-2.5-flash"

    # Ranking weights
    weight_semantic: float = 0.25
    weight_skill: float = 0.30
    weight_experience: float = 0.20
    weight_behavioral: float = 0.15
    weight_career_growth: float = 0.10

    class Config:
        env_file = ".env"
        env_file_encoding = "utf-8"


@lru_cache()
def get_settings() -> Settings:
    return Settings()
