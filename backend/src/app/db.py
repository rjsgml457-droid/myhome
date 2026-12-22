from collections.abc import Iterator
from functools import lru_cache

from fastapi import Request
from sqlalchemy import create_engine, event
from sqlalchemy.engine import URL, Engine, make_url
from sqlalchemy.orm import Session
from sqlalchemy.pool import NullPool

from .models import Base


def make_engine(url: str | URL, **kwargs) -> Engine:
    url = make_url(url)
    # hide_parameters: 오류 로그에 비밀번호 해시와 글 내용이 남지 않게 한다.
    engine = create_engine(url, hide_parameters=True, **kwargs)
    if engine.dialect.name == "sqlite":
        # SQLite는 연결마다 켜야 외래 키 규칙이 동작한다.
        event.listen(engine, "connect", lambda conn, _: conn.execute("pragma foreign_keys = on"))
        # SQLite에는 스키마가 없어 app.tours를 tours로 바꿔 쓴다.
        engine = engine.execution_options(schema_translate_map={"app": None})
        # Supabase의 테이블은 Alembic이 만든다. SQLite만 여기서 만든다.
        Base.metadata.create_all(engine)
    return engine


@lru_cache
def local_engine() -> Engine:
    """내 PC에서 backend/.env의 DB에 연결한다."""
    # Workers에는 설정 파일이 없어 여기서만 읽는다.
    from .config import settings

    url = settings.sqlalchemy_url
    if url.get_backend_name() != "postgresql":
        return make_engine(url)
    connect_args = {"connect_timeout": 10}
    if (url.host or "").endswith((".supabase.com", ".supabase.co")):
        connect_args["sslmode"] = "require"
    return make_engine(url, pool_pre_ping=True, connect_args=connect_args)


@lru_cache(maxsize=1)
def worker_engine(user: str, password: str, host: str, port: int, database: str) -> Engine:
    """Workers에서 Hyperdrive를 거쳐 Supabase에 연결한다."""
    return make_engine(
        URL.create("postgresql+pg8000", user, password, host, port, database),
        # Workers는 요청끼리 연결을 나눠 쓸 수 없다. 연결은 Hyperdrive가 모아 둔다.
        poolclass=NullPool,
        # DB까지의 암호화는 Hyperdrive가 맡는다.
        connect_args={"ssl_context": False},
    )


def get_session(request: Request) -> Iterator[Session]:
    env = request.scope.get("env")
    if env is None:
        engine = local_engine()
    else:
        db = env.HYPERDRIVE
        engine = worker_engine(db.user, db.password, db.host, int(db.port), db.database)
    with Session(engine, expire_on_commit=False) as session:
        yield session
