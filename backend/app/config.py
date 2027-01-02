from pydantic_settings import BaseSettings
from functools import lru_cache
import os


class Settings(BaseSettings):
    # Database
    DATABASE_URL: str = "postgresql+psycopg2://postgres:postgres@localhost:5432/aiic_ivp"

    # Security
    SECRET_KEY: str = "change-this-to-a-strong-random-secret-key"
    ALGORITHM: str = "HS256"
    ACCESS_TOKEN_EXPIRE_MINUTES: int = 60

    # Brevo
    BREVO_API_KEY: str = ""
    BREVO_SENDER_EMAIL: str = "noreply@your-domain.com"
    BREVO_SENDER_NAME: str = "AIIC IVP Portal"

    # AI Detection
    AI_MODEL_ID: str = "nakas/gpttrace-ettin150-text-v5e"
    AI_MODEL_PATH: str = "./models/ai-detect"
    AI_DEVICE: str = "cpu"

    # File storage
    UPLOAD_DIR: str = "./uploads"
    MAX_UPLOAD_MB: int = 10

    # CORS
    CORS_ORIGINS: str = "http://localhost:8877,http://127.0.0.1:8877"

    class Config:
        env_file = ".env"
        env_file_encoding = "utf-8"


@lru_cache
def get_settings() -> Settings:
    return Settings()


settings = get_settings()
