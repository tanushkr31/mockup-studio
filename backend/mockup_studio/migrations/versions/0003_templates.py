import sqlalchemy as sa
from alembic import op

revision = "0003_templates"
down_revision = "0002_draft"


def upgrade():
    op.add_column("drafts", sa.Column("template_ref", sa.String(43), nullable=True))
    op.create_table(
        "template_revisions",
        sa.Column("template_id", sa.String(32), primary_key=True),
        sa.Column("revision", sa.Integer(), primary_key=True),
        sa.Column("manifest", sa.Text(), nullable=False),
        sa.Column("thumbnail", sa.LargeBinary(), nullable=False),
        sa.Column("created_at", sa.Text(), nullable=False, server_default=sa.text("CURRENT_TIMESTAMP")),
    )
    op.create_table(
        "template_assets",
        sa.Column("template_id", sa.String(32), primary_key=True),
        sa.Column("revision", sa.Integer(), primary_key=True),
        sa.Column("asset_id", sa.String(64), sa.ForeignKey("assets.id", ondelete="RESTRICT"), primary_key=True),
        sa.ForeignKeyConstraint(["template_id", "revision"],
                                ["template_revisions.template_id", "template_revisions.revision"]),
    )
    op.create_index("ix_template_assets_asset_id", "template_assets", ["asset_id"])


def downgrade():
    op.drop_table("template_assets")
    op.drop_table("template_revisions")
    op.drop_column("drafts", "template_ref")
