import logging
from contextlib import asynccontextmanager
from typing import Annotated

from fastapi import Depends, FastAPI, Request
from fastapi.exceptions import RequestValidationError
from fastapi.responses import JSONResponse
from sqlalchemy import text
from sqlalchemy.exc import DataError, DBAPIError
from sqlalchemy.orm import Session
from starlette.exceptions import HTTPException

from .config import BACKEND_DIR, settings
from .db import engine, get_session
from .frontend import add_frontend
from .models import Base
from .routers import comments, reports, reviews, tours

logger = logging.getLogger("uvicorn.error")
ERROR_CODES = {403: "wrong_password", 404: "not_found", 422: "invalid_input", 429: "too_many_requests"}


@asynccontextmanager
async def lifespan(_: FastAPI):
    # Supabase의 테이블은 Alembic이 만든다. 내 PC의 SQLite만 여기서 만든다.
    if engine.dialect.name == "sqlite":
        Base.metadata.create_all(engine)
    yield


# API 문서(/docs)는 개발할 때만 연다.
app = FastAPI(
    title="주말출발 API",
    lifespan=lifespan,
    openapi_url=None if settings.production else "/openapi.json",
)
app.include_router(tours.router)
app.include_router(reviews.router)
app.include_router(comments.router)
app.include_router(reports.router)


@app.middleware("http")
async def add_security_headers(request: Request, call_next):
    response = await call_next(request)
    response.headers["X-Content-Type-Options"] = "nosniff"
    response.headers["X-Frame-Options"] = "DENY"
    response.headers["Referrer-Policy"] = "strict-origin-when-cross-origin"
    return response


def error(status: int, code: str, message: str) -> JSONResponse:
    return JSONResponse({"code": code, "message": message}, status_code=status)


@app.exception_handler(HTTPException)
def on_http_error(_: Request, exc: HTTPException):
    return error(exc.status_code, ERROR_CODES.get(exc.status_code, "error"), str(exc.detail))


@app.exception_handler(RequestValidationError)
def on_validation_error(_: Request, exc: RequestValidationError):
    return error(422, "invalid_input", "입력한 값을 확인해 주세요.")


@app.exception_handler(DataError)
def on_data_error(_: Request, exc: DataError):
    # NUL 글자처럼 DB가 받을 수 없는 값
    return error(422, "invalid_input", "입력한 값을 확인해 주세요.")


@app.exception_handler(DBAPIError)
def on_db_error(_: Request, exc: DBAPIError):
    logger.error("DB 오류", exc_info=exc)
    return error(503, "db_unavailable", "데이터를 불러오지 못했어요. 잠시 뒤 다시 시도해 주세요.")


@app.get("/api/health", summary="서버와 DB 연결 확인")
def health(session: Annotated[Session, Depends(get_session)]):
    session.execute(text("select 1"))
    return {"status": "ok", "database": session.get_bind().dialect.name}


# 나머지 주소를 모두 받으므로 API보다 뒤에 둔다.
if settings.production:
    add_frontend(app, BACKEND_DIR.parent / "frontend" / "dist")
