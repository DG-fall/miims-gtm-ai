"""SQLAlchemy model: claim.py."""
from uuid import UUID
from sqlalchemy import ForeignKey, String, Text, Uuid
from sqlalchemy.orm import Mapped, mapped_column
from app.db.models.base import Base, TimestampMixin, UUIDPrimaryKeyMixin

class Claim(UUIDPrimaryKeyMixin, TimestampMixin, Base):
    __tablename__ = "claims"
    project_id: Mapped[UUID] = mapped_column(Uuid(as_uuid=True), ForeignKey("projects.id", ondelete="CASCADE"), nullable=False, index=True)
    text: Mapped[str] = mapped_column(Text, nullable=False)
    status: Mapped[str] = mapped_column(String(32), nullable=False, default="unverified")  # unverified | verified | disputed
    source_ref: Mapped[str | None] = mapped_column(String(500))
    claim_type: Mapped[str] = mapped_column(String(32), nullable=False, default="BENEFIT")  # BENEFIT, FEATURE, PERFORMANCE, etc.
    reviewer_note: Mapped[str | None] = mapped_column(Text)
