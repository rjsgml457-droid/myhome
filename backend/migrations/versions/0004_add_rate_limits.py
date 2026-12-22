"""횟수 제한 기록과 비밀번호 암호화 기능"""

from alembic import op

revision = "0004"
down_revision = "0003"
branch_labels = None
depends_on = None

UPGRADE = """
create schema if not exists extensions;
create extension if not exists pgcrypto with schema extensions;

create table app.rate_limits (
  key         text primary key,
  hits        integer not null,
  expires_at  timestamptz not null
);

create index rate_limits_expires_at_idx on app.rate_limits (expires_at);

alter table app.rate_limits enable row level security;
"""


def upgrade() -> None:
    op.execute(UPGRADE)


def downgrade() -> None:
    op.execute("drop table app.rate_limits")
