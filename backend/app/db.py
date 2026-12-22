from collections.abc import Iterator

from sqlalchemy import create_engine, event
from sqlalchemy.engine import URL, Engine, make_url
from sqlalchemy.orm import Session

from .config import settings


def make_engine(url: str | URL, **kwargs) -> Engine:
    url = make_url(url)
    if url.get_backend_name() == "postgresql":
        connect_args = {"connect_timeout": 10}
        if (url.host or "").endswith((".supabase.com", ".supabase.co")):
            connect_args["sslmode"] = "require"
        # Supabase 무료 요금제의 연결 수에 맞춰 최대 10개만 쓴다.
        kwargs = {"pool_size": 5, "max_overflow": 5, "connect_args": connect_args, **kwargs}
    # hide_parameters: 오류 로그에 비밀번호 해시와 글 내용이 남지 않게 한다.
    engine = create_engine(url, pool_pre_ping=True, hide_parameters=True, **kwargs)
    if engine.dialect.name == "sqlite":
        # SQLite는 연결마다 켜야 외래 키 규칙이 동작한다.
        event.listen(engine, "connect", lambda conn, _: conn.execute("pragma foreign_keys = on"))
        # SQLite에는 스키마가 없어 app.tours를 tours로 바꿔 쓴다.
        engine = engine.execution_options(schema_translate_map={"app": None})
    return engine


engine = make_engine(settings.sqlalchemy_url)


def get_session() -> Iterator[Session]:
    with Session(engine) as session:
        yield session
