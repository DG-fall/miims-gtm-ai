"""SQLAlchemy model: asset.py."""
from uuid import UUID
from sqlalchemy import ForeignKey, String, Text, Uuid
from sqlalchemy.orm import Mapped, mapped_column
from app.db.models.base import Base, TimestampMixin, UUIDPrimaryKeyMixin

class Asset(UUIDPrimaryKeyMixin, TimestampMixin, Base):
    __tablename__ = "assets"
    project_id: Mapped[UUID] = mapped_column(Uuid(as_uuid=True), ForeignKey("projects.id", ondelete="CASCADE"), nullable=False, index=True)
    asset_type: Mapped[str] = mapped_column(String(64), nullable=False)
    # ONE_PAGER, EMAIL, BATTLE_CARD, PITCH_DECK, LANDING_PAGE, SOCIAL_POST
    title: Mapped[str] = mapped_column(String(300), nullable=False)
    content: Mapped[str | None] = mapped_column(Text)
    language: Mapped[str] = mapped_column(String(8), nullable=False, default="fr")
    status: Mapped[str] = mapped_column(String(32), nullable=False, default="draft")  # draft | approved
