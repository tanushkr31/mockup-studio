import sqlalchemy as sa
from alembic import op

revision = "0002_draft"
down_revision = "0001_assets"


def upgrade():
    op.create_table(
        "drafts",
        sa.Column("id", sa.Integer(), primary_key=True),
        sa.Column("body", sa.Text(), nullable=False),
    )


def downgrade():
    op.drop_table("drafts")
