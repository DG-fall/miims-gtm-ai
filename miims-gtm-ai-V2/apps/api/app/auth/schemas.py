from datetime import datetime
from uuid import UUID

from pydantic import BaseModel, ConfigDict, EmailStr, Field

from app.common.enums import UserRole


class RegisterRequest(BaseModel):
    email: EmailStr
    password: str = Field(min_length=8, max_length=128)


class LoginRequest(BaseModel):
    email: EmailStr
    password: str = Field(min_length=1, max_length=128)


class UserCreate(BaseModel):
    email: EmailStr
    password: str = Field(min_length=8, max_length=128)
    role: UserRole = UserRole.USER
    organization_id: UUID | None = None
    is_active: bool = True


class UserRead(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: UUID
    email: EmailStr
    role: UserRole
    organization_id: UUID | None = None
    is_active: bool
    created_at: datetime


class UserListItem(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: UUID
    email: EmailStr
    role: UserRole
    organization_id: UUID | None = None
    organization_name: str | None = None
    is_active: bool
    created_at: datetime
    project_count: int = 0
    last_activity_at: str | None = None


class UserUpdate(BaseModel):
    role: UserRole | None = Field(default=None)
    organization_id: UUID | None = Field(default=None)
    is_active: bool | None = Field(default=None)


class UserProjectSummary(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: UUID
    name: str
    status: str
    privacy_level: str
    created_at: datetime


class UserActivityItem(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    action: str
    target_type: str | None = None
    details: str | None = None
    created_at: datetime


class UserDetailRead(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: UUID
    email: EmailStr
    role: UserRole
    organization_id: UUID | None = None
    organization_name: str | None = None
    is_active: bool
    created_at: datetime
    updated_at: datetime
    project_count: int = 0
    last_activity_at: str | None = None
    projects: list[UserProjectSummary] = []
    recent_activity: list[UserActivityItem] = []


# ─── Organisation ───────────────────────────────────────────────────────────

class OrganizationCreate(BaseModel):
    name: str = Field(min_length=1, max_length=200)
    slug: str = Field(min_length=1, max_length=100)
    description: str | None = Field(default=None, max_length=1000)
    is_active: bool = Field(default=True)


class OrganizationUpdate(BaseModel):
    name: str | None = Field(default=None, min_length=1, max_length=200)
    slug: str | None = Field(default=None, min_length=1, max_length=100)
    description: str | None = Field(default=None, max_length=1000)
    is_active: bool | None = Field(default=None)


class OrganizationRead(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: UUID
    name: str
    slug: str
    description: str | None = None
    is_active: bool
    created_at: datetime
    updated_at: datetime


class OrganizationListItem(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: UUID
    name: str
    slug: str
    description: str | None = None
    is_active: bool
    user_count: int = 0
    project_count: int = 0
    created_at: datetime


# ─── Token ──────────────────────────────────────────────────────────────────

class TokenResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"
    expires_in: int


# ─── Admin Stats ────────────────────────────────────────────────────────────

class AdminStats(BaseModel):
    users: dict
    organizations: dict
    projects: dict
    recent_activity: list[dict]


# ─── Audit Log ──────────────────────────────────────────────────────────────

class AuditLogItem(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: UUID
    action: str
    target_type: str | None = None
    target_id: UUID | None = None
    details: str | None = None
    created_at: datetime
    actor_email: str | None = None
    actor_role: str | None = None


class AuditLogList(BaseModel):
    items: list[AuditLogItem]
    total: int
    page: int
    page_size: int
    pages: int


class AuditLogFilter(BaseModel):
    action: str | None = Field(default=None, max_length=100)
    actor_email: str | None = Field(default=None, max_length=320)
    target_type: str | None = Field(default=None, max_length=64)
    date_from: str | None = Field(default=None)
    date_to: str | None = Field(default=None)


# ─── Invitations ──────────────────────────────────────────────────────────────

class InvitationCreate(BaseModel):
    email: EmailStr
    organization_id: UUID
    role: UserRole = UserRole.USER
    expires_in_days: int = Field(default=7, ge=1, le=30)


class InvitationRead(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: UUID
    email: EmailStr
    organization_id: UUID
    role: UserRole
    token: str
    expires_at: datetime
    accepted_at: datetime | None = None
    is_revoked: bool
    created_at: datetime
    updated_at: datetime


class InvitationListItem(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: UUID
    email: EmailStr
    organization_id: UUID
    organization_name: str | None = None
    role: UserRole
    expires_at: datetime
    accepted_at: datetime | None = None
    is_revoked: bool
    created_at: datetime
