"""Organisations: créer la table organizations et lier users/projects

Revision ID: 20261126_0003
Revises: 20261124_0002
Create Date: 2026-11-26

"""

from typing import Sequence, Union

import sqlalchemy as sa
from alembic import op

revision: str = "20261126_0003"
down_revision: Union[str, None] = "20261124_0002"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    # Créer la table organizations
    op.create_table(
        "organizations",
        sa.Column("id", sa.Uuid(), nullable=False),
        sa.Column("name", sa.String(length=200), nullable=False, index=True),
        sa.Column("slug", sa.String(length=100), unique=True, nullable=False, index=True),
        sa.Column("description", sa.Text(), nullable=True),
        sa.Column("is_active", sa.Boolean(), nullable=False, server_default=sa.true()),
        sa.Column(
            "created_at", sa.DateTime(timezone=True), server_default=sa.func.now(), nullable=False
        ),
        sa.Column(
            "updated_at", sa.DateTime(timezone=True), server_default=sa.func.now(), nullable=False
        ),
        sa.PrimaryKeyConstraint("id"),
    )

    # Ajouter la FK sur users.organization_id via batch (SQLite compatible)
    with op.batch_alter_table("users") as batch_op:
        batch_op.create_foreign_key(
            "fk_users_organization_id",
            "organizations",
            ["organization_id"], ["id"],
            ondelete="SET NULL",
        )

    # Ajouter organization_id sur projects (nouvelle colonne FK)
    op.add_column(
        "projects",
        sa.Column("organization_id", sa.Uuid(), nullable=True, index=True),
    )
    with op.batch_alter_table("projects") as batch_op:
        batch_op.create_foreign_key(
            "fk_projects_organization_id",
            "organizations",
            ["organization_id"], ["id"],
            ondelete="SET NULL",
        )


def downgrade() -> None:
    with op.batch_alter_table("projects") as batch_op:
        batch_op.drop_constraint("fk_projects_organization_id", type_="foreignkey")
    op.drop_column("projects", "organization_id")
    with op.batch_alter_table("users") as batch_op:
        batch_op.drop_constraint("fk_users_organization_id", type_="foreignkey")
    op.drop_table("organizations")
