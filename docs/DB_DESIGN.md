# 주말출발 데이터베이스 — 테이블 설계서

작성일 2026-12-22 · 버전 v0.1 · 상태 Supabase(`korea-tour`)에 적용함 · 전체 기획은 [BACKEND_PRD.md](BACKEND_PRD.md)

## 1. 한눈에 보기

```mermaid
erDiagram
    tours ||--o{ reviews : "후기가 달린다"
    reviews ||--o{ comments : "댓글이 달린다"
    reviews ||--o{ reports : "신고된다"
    comments ||--o{ reports : "신고된다"

    tours {
        text contentid PK
        text contenttypeid
        text title
        text addr1
        text tel
        text firstimage
        text overview
        double mapx
        double mapy
        date eventstartdate
        date eventenddate
    }
    reviews {
        bigint id PK
        text contentid FK
        text nickname
        text password_hash
        smallint rating
        text body
        timestamptz created_at
        timestamptz updated_at
        timestamptz hidden_at
    }
    comments {
        bigint id PK
        bigint review_id FK
        text nickname
        text password_hash
        text body
        timestamptz created_at
        timestamptz hidden_at
    }
    reports {
        bigint id PK
        bigint review_id FK
        bigint comment_id FK
        text reason
        timestamptz created_at
    }
```

| 테이블 | 담는 것 | 누가 쓰나 |
|---|---|---|
| `app.tours` | 여행지 | 데이터 넣는 스크립트만. 방문자는 읽기만 한다 |
| `app.reviews` | 여행지별 익명 후기와 별점 | 방문자 |
| `app.comments` | 후기에 달린 익명 댓글 | 방문자 |
| `app.reports` | 후기나 댓글에 대한 신고 | 방문자. 운영자가 읽는다 |

모두 `app` 스키마에 만든다. Supabase 기본 스키마인 `public`은 외부 API로 열릴 수 있어 쓰지 않는다.

## 2. 테이블

### 2.1 `app.tours`

| 컬럼 | 형식 | 빈 값(NULL) | 기본값 | 규칙과 뜻 |
|---|---|---|---|---|
| `contentid` | text | 불가 | | **기본 키**. 숫자로만 된 문자열. TourAPI의 콘텐츠 ID |
| `contenttypeid` | text | 불가 | | 분류 코드. `12` 관광지, `14` 문화시설, `15` 축제공연행사, `39` 음식점 등 |
| `title` | text | 불가 | | 이름. 공백만 있을 수 없다 |
| `addr1` | text | 불가 | `''` | 주소 |
| `tel` | text | 불가 | `''` | 전화번호 |
| `firstimage` | text | 불가 | `''` | 대표 이미지 주소 |
| `overview` | text | 불가 | `''` | 소개. 문단은 줄바꿈으로 나눈다 |
| `mapx` | double precision | 가능 | | 경도 |
| `mapy` | double precision | 가능 | | 위도 |
| `eventstartdate`, `eventenddate` | date | 가능 | | 축제 시작일과 종료일. 축제가 아니면 NULL |

- `contentid`를 숫자가 아닌 문자열로 둔다. 화면의 주소와 찜 저장 값이 문자열이라 형식을 맞춘다.
- 글자 컬럼은 값이 없으면 NULL 대신 `''`로 둔다. TourAPI도 빈 문자열로 주고, 화면이 한 가지 경우만 처리하면 된다.
- 좌표가 없을 때는 NULL로 둔다. 0을 넣으면 실제 위치로 오해할 수 있다.

### 2.2 `app.reviews`

| 컬럼 | 형식 | 빈 값(NULL) | 기본값 | 규칙과 뜻 |
|---|---|---|---|---|
| `id` | bigint | 불가 | 자동 증가 | **기본 키** |
| `contentid` | text | 불가 | | **외래 키** → `tours.contentid`. 후기가 있는 여행지는 지울 수 없다 |
| `nickname` | text | 불가 | `'익명'` | 1~20자, 공백만 있을 수 없다. 중복 가능 |
| `password_hash` | text | 불가 | | bcrypt 해시. API 응답과 로그에 넣지 않는다 |
| `rating` | smallint | 불가 | | 1~5 |
| `body` | text | 불가 | | 1~1000자, 공백만 있을 수 없다 |
| `created_at` | timestamptz | 불가 | 현재 시각 | 쓴 시각 |
| `updated_at` | timestamptz | 가능 | | 고친 시각. NULL이면 고친 적 없음 |
| `hidden_at` | timestamptz | 가능 | | 신고로 숨긴 시각. NULL이면 보인다 |

### 2.3 `app.comments`

| 컬럼 | 형식 | 빈 값(NULL) | 기본값 | 규칙과 뜻 |
|---|---|---|---|---|
| `id` | bigint | 불가 | 자동 증가 | **기본 키** |
| `review_id` | bigint | 불가 | | **외래 키** → `reviews.id`. 후기를 지우면 함께 지워진다 |
| `nickname` | text | 불가 | `'익명'` | 1~20자, 공백만 있을 수 없다 |
| `password_hash` | text | 불가 | | bcrypt 해시. API 응답과 로그에 넣지 않는다 |
| `body` | text | 불가 | | 1~300자, 공백만 있을 수 없다 |
| `created_at` | timestamptz | 불가 | 현재 시각 | 쓴 시각 |
| `hidden_at` | timestamptz | 가능 | | 신고로 숨긴 시각. NULL이면 보인다 |

댓글은 수정이 없어 `updated_at`을 두지 않는다.

### 2.4 `app.reports`

| 컬럼 | 형식 | 빈 값(NULL) | 기본값 | 규칙과 뜻 |
|---|---|---|---|---|
| `id` | bigint | 불가 | 자동 증가 | **기본 키** |
| `review_id` | bigint | 가능 | | **외래 키** → `reviews.id`. 후기를 지우면 함께 지워진다 |
| `comment_id` | bigint | 가능 | | **외래 키** → `comments.id`. 댓글을 지우면 함께 지워진다 |
| `reason` | text | 불가 | | `spam` 광고나 도배, `abuse` 욕설이나 비방, `sexual` 음란한 내용, `privacy` 개인정보 노출, `other` 그 밖의 문제 |
| `created_at` | timestamptz | 불가 | 현재 시각 | 신고한 시각 |

`review_id`와 `comment_id` 중 하나만 값이 있다. 신고한 사람의 정보는 저장하지 않는다.

### 2.5 `app.rate_limits`
도배, 비밀번호 대입, 중복 신고를 막는 횟수 기록이다. 시간이 지난 줄은 지운다.

| 컬럼 | 타입 | NULL | 기본값 | 설명 |
|---|---|---|---|---|
| `key` | text | 불가 | | 기본 키. 방문자 IP와 하는 일을 비밀 값과 섞어 되돌릴 수 없게 바꾼 값 |
| `hits` | integer | 불가 | | 횟수 |
| `expires_at` | timestamptz | 불가 | | 이 시각이 지나면 처음부터 다시 센다 |

### 2.6 인덱스

| 인덱스 | 쓰는 곳 |
|---|---|
| `reviews (contentid, id DESC)` | 여행지의 후기를 최신순으로 읽기, 별점 평균 계산, 외래 키 확인 |
| `comments (review_id, id)` | 후기의 댓글을 오래된 순으로 읽기, 댓글 수 세기, 후기 삭제 때 함께 지우기 |
| `reports (review_id)`, `reports (comment_id)` | 글의 신고 수 세기, 글 삭제 때 함께 지우기 |

이름 검색용 인덱스는 만들지 않는다. "포함" 검색에는 일반 인덱스가 듣지 않고, 12건에는 필요도 없다. 실제 데이터로 바꿔 검색이 느려지면 `pg_trgm` 확장을 검토한다.

## 3. 만드는 SQL
아래 SQL은 `backend/migrations/versions/`의 Alembic 마이그레이션 0001~0004이고, 2026-12-22에 Supabase에 적용했다. `backend` 폴더에서 `.venv\Scripts\python -m alembic upgrade head`로 실행한다. 스키마는 `migrations/env.py`가 만든다. 이제 마이그레이션이 기준이고, 구조를 바꾸면 `models.py`와 이 문서도 함께 고친다.

```sql
create schema app;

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
alter table app.alembic_version enable row level security;

-- 0002_add_event_dates.py
alter table app.tours add column eventstartdate date, add column eventenddate date;

-- 0003_add_reports.py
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

-- 0004_add_rate_limits.py
create schema if not exists extensions;
create extension if not exists pgcrypto with schema extensions;

create table app.rate_limits (
  key         text primary key,
  hits        integer not null,
  expires_at  timestamptz not null
);

create index rate_limits_expires_at_idx on app.rate_limits (expires_at);

alter table app.rate_limits enable row level security;
```

- 백엔드는 테이블을 만든 계정으로 접속하므로 RLS의 영향을 받지 않는다. 다른 계정으로 접속하게 바꾸면 권한과 정책을 따로 줘야 한다.
- 글자 수와 별점은 FastAPI에서 먼저 검사하고, DB 규칙은 마지막 안전장치로 둔다. 앞뒤 공백 제거와 "비우면 익명" 처리도 FastAPI가 한다.

## 4. 주요 조회
`:이름`은 서버가 넣는 값이다. 문자열을 이어 붙이지 않고 반드시 바인딩으로 넣는다.

**여행지 목록과 검색** (`GET /api/tours`)
```sql
select t.*, r.rating_avg, coalesce(r.review_count, 0) as review_count
from app.tours t
left join (
  select contentid, round(avg(rating), 1) as rating_avg, count(*) as review_count
  from app.reviews
  where hidden_at is null
  group by contentid
) r using (contentid)
where t.title ilike :pattern escape '\'
  and (t.eventenddate is null or t.eventenddate >= :today)
order by t.title, t.contentid
limit :limit offset :offset;
```
`:pattern`은 검색어의 `\`, `%`, `_` 앞에 `\`를 붙인 뒤 양쪽에 `%`를 더한 값이다. 검색어가 없으면 `%`를 넣는다. 전체 개수(`total`)는 같은 조건으로 따로 센다. `rating_avg`는 `numeric`이라 그대로 내보내면 JSON에서 문자열이 될 수 있으므로, 응답 모양에서 `float`으로 정한다. 목록은 이름순이다. `:today`는 한국 날짜이고, 끝난 축제를 뺀다. 찜 목록(`ids`)과 상세에는 이 조건을 쓰지 않는다.

**후기 목록** (`GET /api/tours/{contentid}/reviews`)
```sql
select r.id, r.contentid, r.nickname, r.rating, r.body, r.created_at, r.updated_at,
       (select count(*) from app.comments c where c.review_id = r.id and c.hidden_at is null) as comment_count
from app.reviews r
where r.contentid = :contentid
  and r.hidden_at is null
  and (cast(:before_id as bigint) is null or r.id < :before_id)
order by r.id desc
limit :limit_plus_one;
```
한 개를 더 읽어서, 더 나오면 `has_more`를 `true`로 준다. `password_hash`가 섞이지 않게 `select *`를 쓰지 않는다.

**후기 수정** (`PATCH /api/reviews/{id}`) — 먼저 `password_hash`를 읽어 비밀번호를 확인한 뒤 실행한다.
```sql
update app.reviews
set rating = :rating, body = :body, updated_at = now()
where id = :id;
```

**신고된 글 관리** — 관리자 화면이 없어 Supabase 대시보드의 SQL Editor에서 실행한다. 숫자 `1`은 처리할 글의 id로 바꾼다.

신고된 후기 보기. 댓글은 `reviews`를 `comments`로, `review_id`를 `comment_id`로 바꾼다.
```sql
select r.id, r.nickname, r.body, r.hidden_at, count(*) as reports, string_agg(distinct p.reason, ', ') as reasons
from app.reviews r
join app.reports p on p.review_id = r.id
group by r.id
order by max(p.created_at) desc;
```
문제없는 후기 되살리기. 신고도 함께 지워야 다음 신고 한 번에 다시 숨겨지지 않는다.
```sql
begin;
delete from app.reports where review_id = 1;
update app.reviews set hidden_at = null where id = 1;
commit;
```
후기를 완전히 지우기. 댓글과 신고도 지워지고 되돌릴 수 없다.
```sql
delete from app.reviews where id = 1;
```

## 5. 여행지 데이터
`backend/scripts/sync_tours.py`가 한국관광공사 API의 `detailCommon2` 응답을 `app.tours`에 넣는다. 범위와 실행 방법은 [BACKEND_PRD.md](BACKEND_PRD.md) 9장에 있다.

| API 필드 | 바꾸는 것 |
|---|---|
| `contentid`, `contenttypeid`, `title`, `addr1`, `tel`, `firstimage`, `overview` | `<br>`은 줄바꿈으로 바꾸고, 다른 태그는 지우고, `&amp;` 같은 표기는 글자로 되돌린다 |
| `mapx`, `mapy` | 문자열을 숫자로. 빈 값과 0은 NULL로 |
| `eventstartdate`, `eventenddate` | `searchFestival2` 응답에서 가져온다. `20261222` 모양을 날짜로, 잘못된 값은 NULL로 |

이미 있는 `contentid`는 새 값으로 덮어쓴다. 새 목록에 없는 여행지는 지우되, 후기가 달린 곳은 남긴다.

## 6. 나중에 필요하면 추가할 것
지금은 만들지 않는다.

| 기능 | 추가할 것 |
|---|---|
| 지역 필터 | `tours`에 법정동 코드 `ldong_regn_cd`, `ldong_signgu_cd` |
| 사진 | 사진 테이블과 Supabase Storage |
