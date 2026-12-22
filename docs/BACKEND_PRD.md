# 주말출발 백엔드 — 기획서

작성일 2026-12-22 · 버전 v0.1 · 상태 여행지, 후기, 댓글과 Supabase 연결까지 내 PC에서 동작. 배포 전 · 화면 기획은 [PRD.md](PRD.md)

## 1. 목적
화면이 JSON 파일 대신 서버와 데이터베이스에서 여행지를 읽게 하고, 로그인 없이 쓰는 **여행지별 후기**를 더한다.

## 2. 결정한 것

| 항목 | 결정 |
|---|---|
| 서버 | Python 3.13 + FastAPI |
| 데이터베이스 | Supabase(PostgreSQL) |
| 여행지 데이터 | 한국관광공사 실제 데이터. 받는 범위는 9장 |
| 게시판 구조 | 여행지별 후기만. 자유게시판은 만들지 않는다 |
| 작성자 | 닉네임 직접 입력, 비우면 "익명" |
| 수정·삭제 | 글마다 정한 비밀번호로 확인 |
| 별점 | 1~5점. 여행지마다 평균과 후기 수를 보여 준다 |
| 추가 기능 | 댓글, 신고와 자동 숨김 |
| 넣지 않는 것 | 좋아요, 사진 올리기, 회원가입 |

질문으로 정하지 않아 **이 문서에서 임시로 정한 것**은 다음과 같다. 다르게 하고 싶으면 개발 전에 바꾼다.
- 댓글에도 비밀번호를 받고, 삭제만 된다. 댓글 수정과 대댓글은 없다.
- 후기를 지우면 달린 댓글도 함께 지운다. 되돌릴 수 없다.
- 신고는 서로 다른 방문자 3명이 하면 글을 숨긴다(`backend/app/routers/reports.py`의 `HIDE_AFTER`).
- 찜은 지금처럼 브라우저 `localStorage`에 둔다. 로그인이 없어 서버에 옮겨도 이점이 없다.

## 3. 전체 구조

```
React 화면 ──/api──▶ FastAPI ──▶ Supabase PostgreSQL
```

- 화면은 Supabase에 직접 접속하지 않는다. 비밀번호 확인과 입력 검사를 모두 FastAPI에서 하기 때문이다.
- 화면은 `frontend/`, 백엔드는 `backend/` 폴더에 둔다. 켜는 방법은 [README](../README.md)에 있다.

## 4. 데이터

테이블은 `tours`, `reviews`, `comments`, `reports` 네 개다. 만드는 SQL과 조회 방법은 [DB_DESIGN.md](DB_DESIGN.md)에 있다. 여행지 하나에 후기가 여러 개, 후기 하나에 댓글이 여러 개 달린다.

### 4.1 `tours` 여행지
화면이 실제로 쓰는 값만 담는다. 이름은 TourAPI와 같게 두어 `frontend/src/lib/tour.js`의 `toTour()`를 그대로 쓴다.

| 컬럼 | 형식 | 화면에서의 쓰임 |
|---|---|---|
| `contentid` | text, 기본 키 | 상세 주소, 찜, 후기 연결 |
| `contenttypeid` | text, 필수 | 분류 이름 |
| `title` | text, 필수 | 이름, 검색 |
| `addr1` | text, 필수(빈 값 가능) | 주소, 지역 이름 |
| `tel` | text, 기본 `''` | 전화 |
| `firstimage` | text, 기본 `''` | 대표 이미지 |
| `overview` | text, 기본 `''` | 소개 |
| `mapx`, `mapy` | double precision, 비울 수 있음 | 아직 안 씀. 지도용 경도·위도 |
| `eventstartdate`, `eventenddate` | date, 비울 수 있음 | 축제 기간과 예정·진행 중·끝남 표시 |

`areacode`는 옮기지 않는다. 화면에서 쓰지 않고, 실제 API에서도 삭제 예정이다. 지역 필터를 만들 때 법정동 코드 컬럼을 새로 추가한다.

### 4.2 `reviews` 후기

| 컬럼 | 형식 | 규칙 |
|---|---|---|
| `id` | bigint, 자동 증가, 기본 키 | |
| `contentid` | text, `tours` 참조 | 후기가 있는 여행지는 지울 수 없다 |
| `nickname` | text | 1~20자, 비우면 "익명" |
| `password_hash` | text | bcrypt 해시. **응답에 절대 넣지 않는다** |
| `rating` | smallint | 1~5 |
| `body` | text | 앞뒤 공백을 뺀 1~1000자 |
| `created_at` | timestamptz | 기본 현재 시각 |
| `updated_at` | timestamptz | 수정한 적 없으면 비어 있음 |

인덱스: `(contentid, id desc)`

### 4.3 `comments` 댓글

| 컬럼 | 형식 | 규칙 |
|---|---|---|
| `id` | bigint, 자동 증가, 기본 키 | |
| `review_id` | bigint, `reviews` 참조 | 후기를 지우면 함께 삭제 |
| `nickname` | text | 1~20자, 비우면 "익명" |
| `password_hash` | text | bcrypt 해시. 응답에 넣지 않는다 |
| `body` | text | 앞뒤 공백을 뺀 1~300자 |
| `created_at` | timestamptz | 기본 현재 시각 |

인덱스: `(review_id, id)`

별점 평균과 후기·댓글 수는 저장하지 않고 조회할 때 계산한다. 저장해 두면 글을 고치거나 지울 때 값이 어긋날 수 있다.

## 5. API

| 메서드와 주소 | 하는 일 |
|---|---|
| `GET /api/tours` | 목록과 검색. `q` 이름 검색, `ids` 찜 목록용 id(쉼표로 구분, 최대 100개), `limit`(기본 50, 최대 200), `offset`. 이름순. 끝난 축제는 빼고, `ids`로 부를 때만 함께 준다 |
| `GET /api/tours/{contentid}` | 여행지 상세 |
| `GET /api/tours/{contentid}/reviews` | 후기 목록, 최신순. `limit`(기본 20, 최대 50), `before_id` |
| `POST /api/tours/{contentid}/reviews` | 후기 쓰기 |
| `PATCH /api/reviews/{id}` | 후기 수정(별점, 내용) |
| `POST /api/reviews/{id}/delete` | 후기 삭제 |
| `GET /api/reviews/{id}/comments` | 댓글 목록, 오래된 순. `limit`(기본 50, 최대 100), `after_id` |
| `POST /api/reviews/{id}/comments` | 댓글 쓰기 |
| `POST /api/comments/{id}/delete` | 댓글 삭제 |
| `POST /api/reviews/{id}/report` | 후기 신고. `{ reason }`을 보내고 `{ hidden }`을 받는다 |
| `POST /api/comments/{id}/report` | 댓글 신고. 위와 같다 |
| `GET /api/health` | 서버와 DB 연결 확인 |

- 삭제에 `DELETE` 대신 `POST …/delete`를 쓴다. 비밀번호를 본문에 담아야 하는데, `DELETE`의 본문은 중간 서버가 버릴 수 있다. 주소에 넣으면 접속 기록에 남는다.
- 후기 목록은 쪽 번호 대신 `before_id`로 이어 받는다. 보는 동안 새 글이 올라와도 같은 글이 두 번 나오지 않는다.

### 주고받는 모양

`GET /api/tours?q=시장`
```json
{
  "items": [
    {
      "contentid": "126510", "contenttypeid": "39", "title": "광장시장",
      "addr1": "서울특별시 종로구 창경궁로 88", "tel": "", "firstimage": "",
      "overview": "빈대떡, 마약김밥…", "mapx": 126.9998, "mapy": 37.5701,
      "eventstartdate": null, "eventenddate": null,
      "rating_avg": 4.3, "review_count": 12
    }
  ],
  "total": 2
}
```
`total`은 조건에 맞는 전체 개수다. 후기가 없으면 `rating_avg`는 `null`이다. 상세 응답은 `items` 안의 항목 하나와 같은 모양이다.

`POST /api/tours/126510/reviews`
```json
{ "nickname": "주말여행자", "password": "비밀번호", "rating": 5, "body": "빈대떡이 맛있어요." }
```

후기 응답
```json
{
  "id": 31, "contentid": "126510", "nickname": "주말여행자", "rating": 5,
  "body": "빈대떡이 맛있어요.", "comment_count": 0,
  "created_at": "2026-12-22T07:30:00Z", "updated_at": null
}
```
후기 목록은 `{ "items": [...], "has_more": true }`로 준다. 댓글 목록도 같다. 수정은 `{ password, rating, body }`, 삭제는 `{ password }`를 보낸다.

### 오류
모든 오류는 `{ "code": "...", "message": "화면에 보여 줄 한국어 문장" }` 모양으로 맞춘다. FastAPI의 기본 검증 오류도 이 모양으로 바꾼다.

| 상태 | `code` | 언제 |
|---|---|---|
| 403 | `wrong_password` | 비밀번호가 다르다 |
| 404 | `not_found` | 여행지, 후기, 댓글이 없다 |
| 422 | `invalid_input` | 글자 수나 별점 범위를 벗어났다 |
| 429 | `too_many_requests` | 너무 자주 쓰거나 신고했다. 비밀번호를 여러 번 틀렸다. 이미 신고한 글이다 |
| 503 | `db_unavailable` | DB에 연결할 수 없다 |

## 6. 익명 게시판 안전장치
로그인이 없어 누가 썼는지 알 수 없으므로, 첫 버전부터 다음을 넣는다.

- **비밀번호**: 4~64자. bcrypt 해시로만 저장하고(계산은 DB의 pgcrypto가 한다) 로그에 남기지 않는다. 잊으면 찾을 수 없다고 입력 칸 옆에 안내한다.
- **비밀번호 대입 막기**: 같은 IP가 같은 글에 10분 동안 5번 틀리면 잠시 막는다.
- **도배 막기**: 같은 IP는 후기와 댓글을 합쳐 1분에 5개까지 쓴다.
- **신고**: 서로 다른 IP 3곳에서 신고하면 글을 숨긴다. 숨긴 글은 목록, 별점 평균, 개수에서 빠지고 작성자도 볼 수 없다. 지우지는 않아 되살릴 수 있다. 같은 IP는 같은 글을 하루에 한 번, 모두 합쳐 10분에 10번까지 신고한다.
- **IP 구분**: 배포한 서버에서는 Cloudflare가 적어 주는 `CF-Connecting-IP`로 방문자를 구분한다. 방문자가 꾸밀 수 있는 `X-Forwarded-For`는 쓰지 않는다. IPv6는 앞 64비트가 같으면 한 사람으로 본다.
- **IP 처리**: IP는 저장하지 않는다. 비밀 값과 섞어 되돌릴 수 없게 바꾼 값과 횟수만 `app.rate_limits`에 두고, 정한 시간이 지나면 다음 글쓰기나 신고 때 지운다. Workers는 여러 곳에서 동시에 떠서 메모리로는 셀 수 없다.
- **글 내용**: 일반 텍스트로만 다룬다. React가 기본으로 처리하므로 `dangerouslySetInnerHTML`을 쓰지 않는다.
- **문제 글 관리**: 관리자 화면은 없다. Supabase 대시보드에서 신고된 글을 보고 되살리거나 지운다. SQL은 [DB_DESIGN.md](DB_DESIGN.md) 4장에 있다.

**남는 한계**: 한 사람이 별점을 여러 번 줄 수 있고, 다른 사람의 닉네임을 쓸 수 있다. 신고가 들어와도 알림은 없어 운영자가 가끔 확인해야 한다. 여러 명이 짜면 멀쩡한 글도 숨길 수 있고, 같은 와이파이를 쓰는 사람들은 한 명으로 센다. 하루가 지나면 같은 사람이 다시 신고할 수 있다.

## 7. Supabase 설정
- **전용 스키마**: 테이블을 `public`이 아닌 `app` 스키마에 만든다. `public`의 새 테이블은 프로젝트 설정에 따라 Supabase Data API로 외부에 열릴 수 있고, 그러면 `password_hash`까지 읽힐 수 있다. `app`은 Data API 노출 목록에 넣지 않고, 테이블마다 RLS도 켜 둔다.
- **연결 방식**: 공유 풀러의 세션 모드(포트 5432)를 쓴다. 직접 연결은 무료 요금제에서 IPv6만 된다.
- **프로젝트**: 서울 리전의 `korea-tour`.
- **배포한 서버**: Cloudflare Hyperdrive를 거쳐 연결한다. DB 비밀번호는 Hyperdrive에 저장한다.
- **연결 정보**: 내 PC에서는 git에 올라가지 않는 `backend/.env`에만 둔다. 주소는 `DATABASE_URL`, 비밀번호는 `DATABASE_PASSWORD`에 나눠 넣는다. 화면 코드나 `VITE_` 변수에는 넣지 않는다.
- **무료 요금제**: 7일 동안 활동이 적으면 프로젝트가 멈출 수 있고, 백업을 내려받을 수 없다.

참고: [연결 방식](https://supabase.com/docs/guides/database/connecting-to-postgres), [Data API 보안](https://supabase.com/docs/guides/api/securing-your-api), [무료 프로젝트 일시 정지](https://supabase.com/docs/guides/platform/free-project-pausing) (2026-12-22 확인)

## 8. 화면 연결
2026-12-22에 둘러보기, 상세, 찜 화면을 서버에 연결하고, 상세 화면에 후기와 댓글을 넣었다.

- 둘러보기: 입력이 멈추고 0.3초 뒤에 검색한다. 20곳씩 보여 주고 "더 보기"로 잇는다.
- 찜: 서버에 없는 여행지의 찜은 세지 않는다. 서버에 연결하지 못하면 찜을 그대로 둔다.
- 서버에 연결하지 못하면 "다시 시도" 안내를 보여 준다.
- 개발 서버(`frontend/vite.config.js`)가 `/api/`를 `http://127.0.0.1:8000`으로 넘긴다.
- 사진은 공공누리 조건에 따라 화면 아래에 출처(한국관광공사)를 표시한다.

## 9. 여행지 데이터와 남은 결정

### 받는 방법
`backend` 폴더에서 `.venv\Scripts\python -m scripts.sync_tours`를 실행한다. 자동으로 갱신되지 않으므로 새 데이터가 필요할 때 다시 실행한다.

- 범위: 서울·부산·강원·제주에서 관광지, 문화시설, 음식점, 축제를 10곳씩. 대표 이미지가 있는 곳 중 최근 수정순이다. 경복궁은 검색창 예시라 항상 넣는다.
- 축제는 오늘 이후에 열리거나 진행 중인 것만 받는다. 2026-12-22 기준 부산과 강원은 6건, 제주는 0건이라 전체는 143곳이다.
- 다시 받으면 목록에서 빠진 곳은 지운다. 후기가 달린 곳은 남긴다.
- 모두 받은 뒤에만 저장한다. 중간에 실패하면 DB는 그대로다.
- 인증키는 `.env.local`의 `TOUR_API_KEY`를 화면 개발 서버와 함께 쓴다.

### 실제 데이터의 특징
- 호출 제한은 기능마다 하루 1,000회와, 짧은 시간에 50회(1분 안에 풀림)다. 상세를 한 곳씩 불러야 해서 한 번 실행에 2~3분 걸린다.
- 143곳 중 121곳은 전화번호가 비어 있다. 필요하면 `detailIntro2`의 문의처 필드를 추가로 받아야 한다.
- 축제 기간은 축제 검색(`searchFestival2`)에서 받아 저장한다. 끝난 축제는 한국 날짜 기준으로 목록과 검색에서 빠지고, 찜 목록과 상세에는 "끝난 축제"로 남는다.

### 아직 정할 것
1. **전화번호를 더 채울지**: 한 곳마다 호출이 한 번씩 늘어난다.
2. **올릴 곳**: 화면은 Cloudflare Pages, 백엔드는 Cloudflare Workers(Python)로 정했다. Pages가 `/api` 요청을 백엔드에 넘겨 주소가 하나이므로 CORS 설정은 필요 없다. 방법은 [DEPLOY.md](DEPLOY.md)에 있다.

## 10. 폴더와 도구

```
backend/
  src/worker.py    Cloudflare Workers의 시작 파일
  src/app/
    main.py        앱 생성, 오류 모양 통일
    config.py      내 PC의 환경 변수
    clock.py       한국 날짜
    db.py          DB 연결
    models.py      테이블
    schemas.py     요청과 응답 모양
    tour_api.py    한국관광공사 API 호출
    security.py    비밀번호 해시, 횟수 제한
    routers/       tours.py, reviews.py, comments.py, reports.py
  migrations/      테이블 변경 기록(Alembic)
  scripts/sync_tours.py  실제 여행지를 받아 tours에 넣기
  scripts/connect_cloudflare.py  Cloudflare와 Supabase 잇기
  tests/
  requirements.txt     내 PC용 패키지
  pyproject.toml       Workers용 패키지
  wrangler.jsonc       Workers 설정
  .env.example
```

FastAPI, Uvicorn, SQLAlchemy 2, psycopg 3, Alembic, pydantic-settings를 쓰고(Workers에서는 psycopg 대신 pg8000), 테스트는 pytest와 httpx로 한다. 테스트는 실제 데이터를 건드리지 않게 메모리 속 SQLite에서 돌린다.

## 11. 만드는 순서
진행 상황(2026-12-22): 1~5번을 했다. `backend/.env`의 `DATABASE_URL`을 비우면 Supabase 대신 내 PC의 SQLite 파일(`backend/dev.db`)을 쓴다. 받은 값은 개발용 화면 `/backend-data`에서 표로 볼 수 있다.

1. Supabase 프로젝트 만들기(직접), `.gitignore`와 `backend/` 준비, `/api/health`로 연결 확인
2. 테이블 만들기, 여행지 데이터 넣기
3. 여행지 API를 만들고 둘러보기·상세·찜 화면 연결
4. 후기 API와 화면(별점, 비밀번호, 횟수 제한)
5. 댓글 API와 화면
6. 확인 기준 점검

3번이 끝나면 후기 없이도 지금 화면이 모두 서버 데이터로 동작한다.

## 12. 확인 기준
**여행지**
- "경복궁"을 검색하면 경복궁이 나온다. 없는 이름은 0건 안내가 나온다.
- 검색어에 `%`나 `_`를 넣어도 글자 그대로 찾는다.
- 찜 목록, 새로고침, 없는 상세 주소가 지금과 똑같이 동작한다.

**후기와 댓글**
- 후기를 쓰면 목록 맨 위에 나오고 평균 별점과 후기 수가 바뀐다.
- 닉네임을 비우면 "익명"으로 보인다. 공백만 있는 내용, 0점이나 6점, 1001자는 거절된다.
- 틀린 비밀번호로는 수정·삭제되지 않는다. 5번 틀리면 잠시 막힌다.
- 후기를 지우면 댓글도 사라진다.
- `<script>`를 써도 실행되지 않고 글자로 보인다.
- 서로 다른 방문자 3명이 신고하면 글이 사라지고, 같은 사람이 여러 번 신고해도 한 번으로 센다.

**안전**
- 어떤 응답에도 `password`나 `password_hash`가 없다.
- Supabase의 공개 키로 Data API를 불러도 `app`의 테이블을 읽을 수 없다.
- 서버나 DB가 꺼져 있으면 화면이 멈추지 않고 "다시 시도" 안내가 나온다.
