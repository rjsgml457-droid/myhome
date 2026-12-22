# 주말출발 배포 안내

화면은 Cloudflare Pages, 백엔드는 Cloudflare Workers(Python), DB는 Supabase에서 돌아간다. 요금과 조건은 2026-12-22에 확인했다.

## 1. 구조

```
브라우저 → Pages korea-tour (화면)
             └ /api/* → Worker myhome-api (FastAPI) → Hyperdrive → Supabase korea-tour
```

- 주소는 https://korea-tour-afm.pages.dev 하나다. 백엔드는 따로 공개하지 않고 Pages를 거쳐서만 부른다.
- `frontend/functions/api/[[path]].js`가 `/api` 요청을 백엔드에 넘긴다. 두 곳은 `API`라는 서비스 연결로 이어진다.
- Hyperdrive는 Workers와 Supabase를 잇는 통로다. DB 비밀번호는 여기에만 저장한다.

## 2. 처음 한 번만

1. `backend` 폴더에서 연결 통로를 만든다. 브라우저가 열리면 Cloudflare 로그인을 허용한다.
   ```powershell
   .venv/Scripts/python -m scripts.connect_cloudflare
   ```
2. 백엔드를 올린다(3장).
3. Worker `myhome-api`에 비밀 값 `LIMIT_SECRET`을 넣는다. 방문자 IP를 되돌릴 수 없게 바꿀 때 쓰는 아무 긴 문자열이다.
4. Pages 프로젝트 `korea-tour`를 설정한다.
   - 루트 디렉터리: `frontend`, 빌드 명령: `npm run build`, 출력 폴더: `dist`
   - 서비스 연결(Service binding): 이름 `API`, Worker `myhome-api`

## 3. 다시 올리기

- **화면**: `main`에 push하면 Pages가 자동으로 올린다.
- **백엔드**: `main`에 push하면 Workers Builds가 자동으로 올린다. `backend` 폴더가 바뀔 때만 실행한다.
  - 루트 디렉터리 `backend`, 빌드 명령 없음, 배포 명령 `uv run pywrangler deploy`
  - 빌드 변수 `SKIP_DEPENDENCY_INSTALL=1`: 빌드 서버가 패키지를 미리 설치하지 않게 한다. 배포 명령이 `uv.lock`대로 설치한다.
  - `backend`에 `requirements.txt`를 만들면 배포가 멈춘다. 내 PC용 패키지는 `requirements-dev.txt`에 적는다.
  - 결과는 Cloudflare의 `myhome-api` → Deployments에서 본다.
- **패키지 버전**: `backend/pyproject.toml`을 고치면 `backend` 폴더에서 `uv lock`을 실행해 `uv.lock`도 함께 올린다.

## 4. 알아 둘 것

- 배포한 사이트와 내 PC의 개발 서버가 **같은 DB**를 쓴다. 내 PC에서 쓴 후기도 실제 사이트에 보인다. 연습할 때는 `backend/.env`의 `DATABASE_URL`을 비워 내 PC의 SQLite 파일을 쓴다.
- 테이블이 바뀌면 백엔드를 올리기 전에 내 PC에서 `alembic upgrade head`를 실행한다.
- 여행지 갱신은 내 PC에서 `scripts.sync_tours`를 실행한다. 그래서 `TOUR_API_KEY`는 Cloudflare에 넣지 않는다.
- Workers 무료 요금제는 하루 10만 번, 요청마다 계산 시간 10ms까지다. DB를 기다리는 시간은 넣지 않는다. 넘으면 오류 1102가 난다. 유료는 월 5달러부터다.
- DB 비밀번호를 바꾸면 `backend/.env`를 고치고 `scripts.connect_cloudflare`를 다시 실행한다.
- Supabase 무료 프로젝트는 7일 동안 활동이 적으면 멈출 수 있다. 멈추면 Supabase 대시보드에서 다시 켠다.

참고: [Python Workers](https://developers.cloudflare.com/workers/languages/python/), [Hyperdrive와 Supabase](https://developers.cloudflare.com/hyperdrive/examples/connect-to-postgres/postgres-database-providers/supabase/), [Workers 한도](https://developers.cloudflare.com/workers/platform/limits/)
