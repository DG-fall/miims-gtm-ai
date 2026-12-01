import os
import sqlite3
from pathlib import Path

import pytest
from alembic import command
from alembic.config import Config

from app.config import get_settings

API_ROOT = Path(__file__).resolve().parents[2]


def test_alembic_upgrade_creates_users_and_projects(
    tmp_path: Path, monkeypatch: pytest.MonkeyPatch
) -> None:
    database_path = tmp_path / "t1.db"
    monkeypatch.setenv("APP_ENV", "test")
    monkeypatch.setenv("DATABASE_URL", "sqlite+aiosqlite:///" + database_path.as_posix())
    monkeypatch.setenv("REDIS_URL", "redis://localhost:6379/15")
    monkeypatch.setenv("AUTH_TOKEN_SECRET", "test-only-secret-not-for-production")
    get_settings.cache_clear()

    config = Config(str(API_ROOT / "alembic.ini"))
    config.set_main_option("script_location", str(API_ROOT / "migrations"))
    command.upgrade(config, "head")

    with sqlite3.connect(database_path) as connection:
        tables = {
            row[0]
            for row in connection.execute("SELECT name FROM sqlite_master WHERE type = 'table'")
        }
    assert {"users", "projects"} <= tables
    get_settings.cache_clear()


@pytest.mark.skipif(
    not os.environ.get("MIIMS_TEST_POSTGRES_URL", "").startswith("postgresql"),
    reason="PostgreSQL non joignable : DATABASE_URL postgres absent au lancement des tests.",
)
def test_alembic_upgrade_postgres(monkeypatch: pytest.MonkeyPatch) -> None:
    monkeypatch.setenv("DATABASE_URL", os.environ["MIIMS_TEST_POSTGRES_URL"])
    get_settings.cache_clear()
    config = Config(str(API_ROOT / "alembic.ini"))
    config.set_main_option("script_location", str(API_ROOT / "migrations"))
    command.upgrade(config, "head")
    get_settings.cache_clear()
