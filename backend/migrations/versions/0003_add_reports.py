"""신고와 숨김"""

from alembic import op

revision = "0003"
down_revision = "0002"
branch_labels = None
depends_on = None

UPGRADE = """
alter table app.reviews add column hidden_at timestamptz;
alter table app.comments add column hidden_at timestamptz;

create table app.reports (
  id          bigint generated always as identity primary key,
  review_id   bigint references app.reviews (id) on delete cascade,
  comment_id  bigint references app.comments (id) on delete cascade,
  reason      text not null check (reason in ('spam', 'abuse', 'sexual', 'privacy', 'other')),
  created_at  timestamptz not null default now(),
  check (num_nonnulls(review_id, comment_id) = 1)
);

create index reports_review_id_idx on app.reports (review_id);
create index reports_comment_id_idx on app.reports (comment_id);

alter table app.reports enable row level security;
"""


def upgrade() -> None:
    op.execute(UPGRADE)


def downgrade() -> None:
    op.execute("drop table app.reports")
    op.execute("alter table app.comments drop column hidden_at")
    op.execute("alter table app.reviews drop column hidden_at")
