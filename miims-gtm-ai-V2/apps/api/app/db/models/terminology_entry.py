"""SQLAlchemy model: terminology_entry.py."""
from uuid import UUID
from sqlalchemy import Boolean, ForeignKey, String, Uuid
from sqlalchemy.orm import Mapped, mapped_column
from app.db.models.base import Base, TimestampMixin, UUIDPrimaryKeyMixin


class TerminologyEntry(UUIDPrimaryKeyMixin, TimestampMixin, Base):
    __tablename__ = "terminology_entries"

    project_id: Mapped[UUID] = mapped_column(
        Uuid(as_uuid=True),
        ForeignKey("projects.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )
    term: Mapped[str] = mapped_column(String(200), nullable=False)
    preferred: Mapped[str] = mapped_column(String(200), nullable=False)
    is_forbidden: Mapped[bool] = mapped_column(Boolean, nullable=False, default=False)
    context_note: Mapped[str | None] = mapped_column(String(500))
