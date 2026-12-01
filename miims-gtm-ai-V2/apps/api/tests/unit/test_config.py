import pytest
from pydantic import ValidationError

from app.config import Settings, get_settings


def test_settings_load_required_values(monkeypatch: pytest.MonkeyPatch) -> None:
    monkeypatch.setenv("APP_ENV", "test")
    monkeypatch.setenv("DATABASE_URL", "sqlite+aiosqlite:///:memory:")
    monkeypatch.setenv("REDIS_URL", "redis://localhost:6379/0")
    monkeypatch.setenv("DEFAULT_LANGUAGE", "en")
    monkeypatch.setenv("MAX_UPLOAD_MB", "12")
    monkeypatch.setenv("MAX_DOCUMENTS_PER_PROJECT", "3")
    monkeypatch.setenv("AUTH_TOKEN_SECRET", "another-test-secret-value")
    monkeypatch.delenv("OLLAMA_BASE_URL", raising=False)
    get_settings.cache_clear()
    settings = get_settings()
    assert settings.app_env == "test"
    assert settings.database_url.startswith("sqlite")
    assert settings.redis_url.startswith("redis://")
    assert settings.default_language == "en"
    assert settings.max_upload_mb == 12
    assert settings.max_documents_per_project == 3
    assert settings.ollama_base_url is None
    assert settings.auth_token_secret == "another-test-secret-value"
    get_settings.cache_clear()


def test_settings_reject_missing_database_url(monkeypatch: pytest.MonkeyPatch) -> None:
    monkeypatch.delenv("DATABASE_URL", raising=False)
    monkeypatch.setenv("REDIS_URL", "redis://localhost:6379/0")
    monkeypatch.setenv("AUTH_TOKEN_SECRET", "another-test-secret-value")
    with pytest.raises(ValidationError):
        Settings(_env_file=None)
