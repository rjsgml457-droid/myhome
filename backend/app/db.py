from collections.abc import Iterator

from sqlalchemy import create_engine
from sqlalchemy.engine import Engine
from sqlalchemy.orm import Session

from .config import settings


def make_engine(url: str, **kwargs) -> Engine:
    engine = create_engine(url, pool_pre_ping=True, **kwargs)
    if engine.dialect.name == "sqlite":
        # SQLite에는 스키마가 없어 app.tours를 tours로 바꿔 쓴다.
        engine = engine.execution_options(schema_translate_map={"app": None})
    return engine


engine = make_engine(settings.sqlalchemy_url)


def get_session() -> Iterator[Session]:
    with Session(engine) as session:
        yield session
