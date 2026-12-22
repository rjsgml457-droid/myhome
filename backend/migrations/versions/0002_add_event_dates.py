"""축제 시작일과 종료일"""

from alembic import op

revision = "0002"
down_revision = "0001"
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.execute("alter table app.tours add column eventstartdate date, add column eventenddate date")


def downgrade() -> None:
    op.execute("alter table app.tours drop column eventstartdate, drop column eventenddate")
