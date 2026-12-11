"""Add persistent requirement edit and review history.

Revision ID: 1c9e7b2a4d61
Revises: 0a01f3ef251e
"""
from alembic import op
import sqlalchemy as sa

revision = "1c9e7b2a4d61"
down_revision = "0a01f3ef251e"
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.create_table(
        "requirement_history",
        sa.Column("id", sa.Integer(), primary_key=True),
        sa.Column(
            "requirement_id",
            sa.Integer(),
            sa.ForeignKey("requirements.id", ondelete="CASCADE"),
            nullable=False,
        ),
        sa.Column(
            "changed_by_id",
            sa.Integer(),
            sa.ForeignKey("users.id", ondelete="RESTRICT"),
            nullable=False,
        ),
        sa.Column("change_type", sa.String(length=30), nullable=False),
        sa.Column("previous_values", sa.JSON(), nullable=False),
        sa.Column("new_values", sa.JSON(), nullable=False),
        sa.Column("created_at", sa.DateTime(timezone=True), server_default=sa.func.now(), nullable=False),
    )
    op.create_index(
        "ix_requirement_history_requirement_id",
        "requirement_history",
        ["requirement_id"],
    )
    op.create_index(
        "ix_requirement_history_created_at",
        "requirement_history",
        ["created_at"],
    )


def downgrade() -> None:
    op.drop_index("ix_requirement_history_created_at", table_name="requirement_history")
    op.drop_index("ix_requirement_history_requirement_id", table_name="requirement_history")
    op.drop_table("requirement_history")
