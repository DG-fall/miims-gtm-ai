"""SQLAlchemy model: audit_event.py.

Journal d'audit des actions sensibles (RBAC, gestion utilisateurs, projets).
"""
from sqlalchemy import String, ForeignKey, Text, Uuid
from sqlalchemy.orm import Mapped, mapped_column, relationship
from uuid import UUID

from app.db.models.base import Base, TimestampMixin, UUIDPrimaryKeyMixin


class AuditEvent(UUIDPrimaryKeyMixin, TimestampMixin, Base):
    __tablename__ = "audit_events"

    actor_id: Mapped[UUID | None] = mapped_column(
        Uuid(as_uuid=True), ForeignKey("users.id", ondelete="SET NULL"), nullable=True, index=True
    )
    action: Mapped[str] = mapped_column(String(100), nullable=False, index=True)
    target_type: Mapped[str | None] = mapped_column(String(64), nullable=True)
    target_id: Mapped[UUID | None] = mapped_column(Uuid(as_uuid=True), nullable=True, index=True)
    details: Mapped[str | None] = mapped_column(Text, nullable=True)

    # Relation vers l'utilisateur qui a effectué l'action
    actor: Mapped["User | None"] = relationship("User", foreign_keys=[actor_id])
