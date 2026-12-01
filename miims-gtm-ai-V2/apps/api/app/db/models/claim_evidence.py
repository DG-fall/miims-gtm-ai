"""SQLAlchemy model: claim_evidence.py.

Lien entre une affirmation (claim) et sa preuve (un chunk de document).
Une affirmation sans preuve ne doit pas être marquée comme vérifiée.
"""
from uuid import UUID
from sqlalchemy import Float, ForeignKey, String, Text, Uuid
from sqlalchemy.orm import Mapped, mapped_column
from app.db.models.base import Base, TimestampMixin, UUIDPrimaryKeyMixin


class ClaimEvidence(UUIDPrimaryKeyMixin, TimestampMixin, Base):
    __tablename__ = "claim_evidences"
    claim_id: Mapped[UUID] = mapped_column(
        Uuid(as_uuid=True), ForeignKey("claims.id", ondelete="CASCADE"), nullable=False, index=True
    )
    chunk_id: Mapped[UUID] = mapped_column(
        Uuid(as_uuid=True), ForeignKey("document_chunks.id", ondelete="CASCADE"), nullable=False, index=True
    )
    document_id: Mapped[UUID] = mapped_column(
        Uuid(as_uuid=True), ForeignKey("documents.id", ondelete="CASCADE"), nullable=False, index=True
    )
    # Score de similarité / pertinence entre le claim et le chunk (0..1)
    score: Mapped[float] = mapped_column(Float, nullable=False, default=0.0)
    # Extrait du chunk qui justifie le lien
    excerpt: Mapped[str] = mapped_column(Text, nullable=False, default="")
    # Type de relation : "supports" | "contradicts" | "related"
    relation: Mapped[str] = mapped_column(String(32), nullable=False, default="related")
