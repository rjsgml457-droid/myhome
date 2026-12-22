"""여행지, 후기, 댓글 테이블. app 스키마는 env.py가 만든다."""

from alembic import op

revision = "0001"
down_revision = None
branch_labels = None
depends_on = None

UPGRADE = r"""
create table app.tours (
  contentid      text primary key check (contentid ~ '^[0-9]+$'),
  contenttypeid  text not null check (contenttypeid ~ '^[0-9]+$'),
  title          text not null check (title ~ '\S'),
  addr1          text not null default '',
  tel            text not null default '',
  firstimage     text not null default '',
  overview       text not null default '',
  mapx           double precision,
  mapy           double precision
);

create table app.reviews (
  id             bigint generated always as identity primary key,
  contentid      text not null references app.tours (contentid) on delete restrict,
  nickname       text not null default '익명'
                 check (nickname ~ '\S' and char_length(nickname) <= 20),
  password_hash  text not null,
  rating         smallint not null check (rating between 1 and 5),
  body           text not null check (body ~ '\S' and char_length(body) <= 1000),
  created_at     timestamptz not null default now(),
  updated_at     timestamptz
);

create table app.comments (
  id             bigint generated always as identity primary key,
  review_id      bigint not null references app.reviews (id) on delete cascade,
  nickname       text not null default '익명'
                 check (nickname ~ '\S' and char_length(nickname) <= 20),
  password_hash  text not null,
  body           text not null check (body ~ '\S' and char_length(body) <= 300),
  created_at     timestamptz not null default now()
);

create index reviews_contentid_id_idx on app.reviews (contentid, id desc);
create index comments_review_id_id_idx on app.comments (review_id, id);

-- 정책을 만들지 않고 RLS만 켜서, 테이블 소유자(백엔드) 말고는 한 줄도 읽지 못하게 한다.
alter table app.tours enable row level security;
alter table app.reviews enable row level security;
alter table app.comments enable row level security;
alter table app.alembic_version enable row level security
"""


def upgrade() -> None:
    op.execute(UPGRADE)


def downgrade() -> None:
    op.execute("drop table app.comments, app.reviews, app.tours")
