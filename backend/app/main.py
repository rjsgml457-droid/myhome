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

from .db import engine, get_session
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


app = FastAPI(title="주말출발 API", lifespan=lifespan)
app.include_router(tours.router)
app.include_router(reviews.router)
app.include_router(comments.router)
app.include_router(reports.router)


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
