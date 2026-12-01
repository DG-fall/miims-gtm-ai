"""SQLAlchemy model: brand_kit.py."""
from uuid import UUID
from sqlalchemy import ForeignKey, String, Text, Uuid
from sqlalchemy.orm import Mapped, mapped_column
from app.db.models.base import Base, TimestampMixin, UUIDPrimaryKeyMixin


class BrandKit(UUIDPrimaryKeyMixin, TimestampMixin, Base):
    __tablename__ = "brand_kits"

    project_id: Mapped[UUID] = mapped_column(
        Uuid(as_uuid=True),
        ForeignKey("projects.id", ondelete="CASCADE"),
        nullable=False,
        unique=True,
        index=True,
    )
    tone: Mapped[str] = mapped_column(String(50), nullable=False, default="professional")
    brand_name: Mapped[str | None] = mapped_column(String(200))
    tagline: Mapped[str | None] = mapped_column(String(300))
    forbidden_words: Mapped[str | None] = mapped_column(Text)
    mandatory_terms: Mapped[str | None] = mapped_column(Text)
    style_notes: Mapped[str | None] = mapped_column(Text)
