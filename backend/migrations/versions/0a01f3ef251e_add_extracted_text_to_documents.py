"""add extracted text to documents"""

from alembic import op
import sqlalchemy as sa

revision = "0a01f3ef251e"
down_revision = "a2d8567271cf"
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.add_column(
        "documents",
        sa.Column("extracted_text", sa.Text(), nullable=True),
    )


def downgrade() -> None:
    op.drop_column("documents", "extracted_text")