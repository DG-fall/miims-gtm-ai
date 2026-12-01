from sqlalchemy import CheckConstraint, Enum, ForeignKey, String, Uuid
from sqlalchemy.orm import Mapped, mapped_column, relationship
from uuid import UUID

from app.common.enums import PrivacyLevel, ProjectStatus
from app.db.models.base import Base, TimestampMixin, UUIDPrimaryKeyMixin


class Project(UUIDPrimaryKeyMixin, TimestampMixin, Base):
    __tablename__ = "projects"
    __table_args__ = (
        CheckConstraint("primary_language IN ('fr', 'en')", name="ck_projects_language"),
    )

    owner_id: Mapped[UUID] = mapped_column(
        Uuid(as_uuid=True),
        ForeignKey("users.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )
    organization_id: Mapped[UUID | None] = mapped_column(
        Uuid(as_uuid=True),
        ForeignKey("organizations.id", ondelete="SET NULL"),
        nullable=True,
        index=True,
    )
    name: Mapped[str] = mapped_column(String(200), nullable=False)
    product_service: Mapped[str | None] = mapped_column(String(200))
    objective: Mapped[str | None] = mapped_column(String(500))
    target_market: Mapped[str | None] = mapped_column(String(200))
    target_customer: Mapped[str | None] = mapped_column(String(200))
    primary_language: Mapped[str] = mapped_column(String(8), nullable=False, default="fr")
    ai_model: Mapped[str | None] = mapped_column(String(100), nullable=True)
    privacy_level: Mapped[PrivacyLevel] = mapped_column(
        Enum(PrivacyLevel, native_enum=False, length=16),
        nullable=False,
        default=PrivacyLevel.INTERNAL,
    )
    status: Mapped[ProjectStatus] = mapped_column(
        Enum(ProjectStatus, native_enum=False, length=32),
        nullable=False,
        default=ProjectStatus.DRAFT,
    )
    organization_ref: Mapped["Organization | None"] = relationship(
        "Organization", back_populates="projects"
    )
    members: Mapped[list["ProjectMember"]] = relationship(
        "ProjectMember", back_populates="project", cascade="all, delete-orphan"
    )

