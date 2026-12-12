"""add requirement intelligence reports

Revision ID: 4b8f2d91c6a0
Revises: 1c9e7b2a4d61
Create Date: 2026-12-12
"""
from alembic import op
import sqlalchemy as sa

revision = "4b8f2d91c6a0"
down_revision = "1c9e7b2a4d61"
branch_labels = None
depends_on = None

def upgrade():
    op.create_table(
        "requirement_intelligence_reports",
        sa.Column("id", sa.Integer(), primary_key=True),
        sa.Column("project_id", sa.Integer(), sa.ForeignKey("projects.id", ondelete="CASCADE"), nullable=False),
        sa.Column("created_by_id", sa.Integer(), sa.ForeignKey("users.id", ondelete="SET NULL"), nullable=True),
        sa.Column("model_name", sa.String(100), nullable=False),
        sa.Column("overall_score", sa.Integer(), nullable=False),
        sa.Column("summary", sa.Text(), nullable=False),
        sa.Column("results", sa.JSON(), nullable=False),
        sa.Column("created_at", sa.DateTime(timezone=True), server_default=sa.func.now(), nullable=False),
    )
    op.create_index("ix_req_intel_project_created", "requirement_intelligence_reports", ["project_id", "created_at"])

def downgrade():
    op.drop_index("ix_req_intel_project_created", table_name="requirement_intelligence_reports")
    op.drop_table("requirement_intelligence_reports")
