"""SQLAlchemy model: linkedin_account.py.

Stores LinkedIn OAuth access tokens per user/project for publishing posts
via the LinkedIn Sharing API (https://docs.microsoft.com/en-us/linkedin/consumer/integrations/self-serve/share-on-linkedin).
"""
from __future__ import annotations

from datetime import datetime, timedelta, timezone
from typing import Any
from uuid import UUID

from sqlalchemy import ForeignKey, String, Uuid, DateTime, Integer
from sqlalchemy.orm import Mapped, mapped_column

from app.db.models.base import Base, TimestampMixin, UUIDPrimaryKeyMixin


class LinkedInAccount(UUIDPrimaryKeyMixin, TimestampMixin, Base):
    __tablename__ = "linkedin_accounts"

    user_id: Mapped[UUID] = mapped_column(
        Uuid(as_uuid=True),
        ForeignKey("users.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )
    project_id: Mapped[UUID | None] = mapped_column(
        Uuid(as_uuid=True),
        ForeignKey("projects.id", ondelete="SET NULL"),
        nullable=True,
        index=True,
    )
    linkedin_user_id: Mapped[str] = mapped_column(String(100), nullable=False, index=True)
    access_token: Mapped[str] = mapped_column(String(500), nullable=False)
    expires_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)
    scope: Mapped[str | None] = mapped_column(String(200), nullable=True)

    def is_expired(self) -> bool:
        if not self.expires_at:
            return True
        return self.expires_at <= datetime.now(timezone.utc)

    def to_dict(self) -> dict[str, Any]:
        return {
            "id": str(self.id),
            "user_id": str(self.user_id),
            "project_id": str(self.project_id) if self.project_id else None,
            "linkedin_user_id": self.linkedin_user_id,
            "scope": self.scope,
            "expires_at": self.expires_at.isoformat() if self.expires_at else None,
        }
