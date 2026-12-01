from functools import lru_cache
from typing import Literal

from pydantic import Field
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    """Configuration serveur. Ne jamais exposer cette classe au frontend."""

    model_config = SettingsConfigDict(
        env_file=r"c:\Users\D I R T\Desktop\MIIMS_GTM_AI_Squelette_Projet_V1.0\miims-gtm-ai\.env",
        extra="ignore",
    )

    app_env: Literal["dev", "test", "prod"] = "dev"
    database_url: str
    redis_url: str
    object_storage_mode: Literal["local", "s3"] = "local"
    object_storage_path: str = "/data/objects"
    ollama_base_url: str | None = None
    default_embedding_model: str = ""
    default_language: Literal["fr", "en"] = "fr"
    max_documents_per_project: int = Field(default=20, gt=0)
    max_upload_mb: int = Field(default=50, gt=0)
    auth_token_secret: str = Field(min_length=16)
    auth_token_ttl_minutes: int = Field(default=60, gt=0)
    # AI Provider (OpenRouter par défaut, compatible OpenAI)
    ai_provider: Literal["openrouter", "openai", "anthropic", "ollama"] = "openrouter"
    openrouter_api_key: str | None = None
    openrouter_base_url: str = "https://openrouter.ai/api/v1"
    openrouter_default_model: str = "openai/gpt-4o-mini"
    openai_api_key: str | None = None
    openai_base_url: str = "https://api.openai.com/v1"
    openai_default_model: str = "gpt-4o-mini"
    anthropic_api_key: str | None = None
    anthropic_default_model: str = "claude-3-5-sonnet-20241022"
    # LinkedIn OAuth (app developer credentials)
    linkedin_client_id: str | None = None
    linkedin_client_secret: str | None = None
    linkedin_redirect_uri: str = "http://localhost:8000/api/v1/linkedin/callback"
    linkedin_scope: str = "w_member_social"
    frontend_url: str = "http://localhost:3000"
    # Email sending (Resend / Brevo / SMTP)
    email_provider: Literal["resend", "brevo", "smtp"] | None = None
    resend_api_key: str | None = None
    brevo_api_key: str | None = None
    email_from: str | None = None
    smtp_host: str | None = None
    smtp_port: int | None = None
    smtp_user: str | None = None
    smtp_password: str | None = None

    @property
    def email_api_key(self) -> str | None:
        """Retourne la clé API selon le provider."""
        if self.email_provider == "resend":
            return self.resend_api_key
        elif self.email_provider == "brevo":
            return self.brevo_api_key
        return None
    # SMS sending (Twilio / OVH)
    sms_provider: Literal["twilio", "ovh"] | None = None
    twilio_account_sid: str | None = None
    twilio_auth_token: str | None = None
    twilio_from_number: str | None = None
    # CORS — origines locales autorisées par défaut
    cors_origins: list[str] = Field(
        default_factory=lambda: ["http://localhost:3000", "http://127.0.0.1:3000", "http://localhost:3001", "http://127.0.0.1:3001", "http://localhost:8000", "http://127.0.0.1:8000"]
    )


@lru_cache
def get_settings() -> Settings:
    return Settings()
