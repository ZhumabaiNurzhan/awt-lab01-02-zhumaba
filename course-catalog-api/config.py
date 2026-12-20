from typing import Literal
from pydantic import Field
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    database_url: str
    secret_key: str = Field(min_length=32)
    environment: str = "development"
    frontend_origin: str = "http://localhost:3000"
    access_token_minutes: int = 15
    max_video_mb: int = 50
    video_dir: str = "videos"
    sql_echo: bool = False
    graphql_introspection: bool = True
    ai_mode: Literal["mock", "live"] = "mock"
    ai_provider: Literal["openai", "gemini"] = "openai"
    openai_api_key: str | None = None
    openai_model: str = "gpt-4.1-mini"
    openai_embedding_model: str = "text-embedding-3-small"
    gemini_api_key: str | None = None
    gemini_model: str = "gemini-3.5-flash-lite"
    embedding_dimensions: int = 256
    search_min_score: float = 0.15
    admin_email: str | None = None
    admin_password: str | None = None
    model_config = SettingsConfigDict(env_file=".env", env_file_encoding="utf-8", extra="ignore")


settings = Settings()
