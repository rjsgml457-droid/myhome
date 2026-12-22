# 주말출발

국내 여행지를 찾고, 로그인 없이 후기를 남기는 사이트예요.

```
frontend/   화면 (React + Vite)
backend/    서버 (FastAPI), 테이블 변경 기록, 데이터 받는 스크립트, 테스트
docs/       기획서, DB 설계서, 배포 안내
```

화면 → `/api` → FastAPI → Supabase PostgreSQL 순서로 연결돼요.

## 처음 한 번만

```powershell
npm --prefix frontend install
```
```powershell
python -m venv backend/.venv
```
```powershell
backend/.venv/Scripts/python -m pip install -r backend/requirements-dev.txt
```

- `.env.example`을 `.env.local`로 복사해 공공데이터 인증키를 넣어요.
- `backend/.env.example`을 `backend/.env`로 복사해 DB 주소와 비밀번호를 넣어요. 비워 두면 내 PC의 SQLite 파일을 써요.

두 파일은 git에 올라가지 않아요. 새 DB라면 `backend` 폴더에서 테이블을 만들고 여행지를 받아요.

```powershell
.venv/Scripts/python -m alembic upgrade head
```
```powershell
.venv/Scripts/python -m scripts.sync_tours
```

## 서버 켜기

터미널 두 개에서 저장소 맨 위 폴더를 열고 하나씩 실행해요.

```powershell
backend/.venv/Scripts/python -m uvicorn app.main:app --app-dir backend/src --port 8000 --reload --reload-dir backend/src
```
```powershell
npm --prefix frontend run dev
```

- 사이트: http://localhost:5173
- API 문서: http://localhost:8000/docs

`backend/.env`를 고치면 백엔드를 다시 켜야 적용돼요.

## 배포

[배포 안내](docs/DEPLOY.md)를 따라 하세요. 화면은 Cloudflare Pages, 백엔드는 Cloudflare Workers에서 돌아가요.

## 확인

```powershell
npm --prefix frontend run lint
```
```powershell
backend/.venv/Scripts/python -m pytest -q -c backend/pytest.ini --rootdir backend backend/tests
```
