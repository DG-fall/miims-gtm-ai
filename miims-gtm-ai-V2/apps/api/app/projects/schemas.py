from datetime import datetime
from typing import Literal
from uuid import UUID

from pydantic import BaseModel, ConfigDict, Field

from app.common.enums import PrivacyLevel, ProjectStatus


class ProjectCreate(BaseModel):
    name: str = Field(min_length=1, max_length=200)
    organization: str | None = Field(default=None, max_length=200)
    product_service: str | None = Field(default=None, max_length=200)
    objective: str | None = Field(default=None, max_length=500)
    target_market: str | None = Field(default=None, max_length=200)
    target_customer: str | None = Field(default=None, max_length=200)
    primary_language: Literal["fr", "en"] = "fr"
    privacy_level: PrivacyLevel = PrivacyLevel.INTERNAL
    ai_model: str | None = None


class ProjectUpdate(BaseModel):
    name: str | None = Field(default=None, min_length=1, max_length=200)
    organization: str | None = Field(default=None, max_length=200)
    product_service: str | None = Field(default=None, max_length=200)
    objective: str | None = Field(default=None, max_length=500)
    target_market: str | None = Field(default=None, max_length=200)
    target_customer: str | None = Field(default=None, max_length=200)
    primary_language: Literal["fr", "en"] | None = None
    privacy_level: PrivacyLevel | None = None
    status: ProjectStatus | None = None
    ai_model: str | None = None


class ProjectRead(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: UUID
    owner_id: UUID
    name: str
    organization_id: UUID | None = None
    organization: str | None = None
    product_service: str | None = None
    objective: str | None = None
    target_market: str | None = None
    target_customer: str | None = None
    primary_language: Literal["fr", "en"]
    privacy_level: PrivacyLevel
    status: ProjectStatus
    ai_model: str | None = None
    created_at: datetime
    updated_at: datetime


# ─── Project Member ──────────────────────────────────────────────────────────

class ProjectMemberCreate(BaseModel):
    user_id: UUID
    role: str = Field(default="member", max_length=32)


class ProjectMemberUpdate(BaseModel):
    role: str | None = Field(default=None, max_length=32)


class ProjectMemberRead(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: UUID
    project_id: UUID
    user_id: UUID
    role: str
    created_at: datetime
    updated_at: datetime

    # Infos utilisateur (remplies à la main dans les routes)
    user_email: str | None = None
    user_role: str | None = None

