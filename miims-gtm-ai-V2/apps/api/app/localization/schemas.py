"""Localization: schemas.py."""
from __future__ import annotations

from pydantic import BaseModel


class TranslateRequest(BaseModel):
    target_language: str = "en"
    asset_ids: list[str] | None = None  # None = tous les assets du projet


class LocalizationStatus(BaseModel):
    project_id: str
    total_assets: int
    translated: int
    languages: list[str]
