"""SQLAlchemy model: invitation.py.

Invitations d'utilisateurs vers une organisation (SUPER_ADMIN)."""
from sqlalchemy import String, ForeignKey, Uuid, DateTime, UniqueConstraint
from sqlalchemy.orm import Mapped, mapped_column, relationship
from uuid import UUID
from datetime import datetime, timezone

from app.db.models.base import Base, UUIDPrimaryKeyMixin


class Invitation(UUIDPrimaryKeyMixin, Base):
    __tablename__ = "invitations"
    __table_args__ = (
        UniqueConstraint("email", "organization_id", name="uq_invitation_email_org"),
    )

    email: Mapped[str] = mapped_column(String(320), nullable=False, index=True)
    organization_id: Mapped[UUID] = mapped_column(
        Uuid(as_uuid=True), ForeignKey("organizations.id", ondelete="CASCADE"), nullable=False, index=True
    )
    role: Mapped[str] = mapped_column(String(32), nullable=False, default="USER")
    token: Mapped[str] = mapped_column(String(64), unique=True, nullable=False, index=True)
    expires_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False)
    accepted_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)
    is_revoked: Mapped[bool] = mapped_column(nullable=False, default=False)

    # Relations
    organization: Mapped["Organization"] = relationship("Organization", back_populates="invitations")