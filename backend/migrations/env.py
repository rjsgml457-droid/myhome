"""Supabase 테이블 변경. backend 폴더에서 .venv\\Scripts\\python -m alembic upgrade head"""

from alembic import context
from sqlalchemy import text

from app.db import local_engine
from app.models import Base

# 변경 기록 테이블도 외부에 열리지 않는 app 스키마에 둔다.
options = {
    "target_metadata": Base.metadata,
    "version_table_schema": "app",
    # Supabase가 관리하는 다른 스키마는 비교하지 않는다.
    "include_schemas": True,
    "include_name": lambda name, type_, _: name == "app" if type_ == "schema" else True,
}
create_schema = text("create schema if not exists app")

if context.is_offline_mode():
    context.configure(dialect_name="postgresql", literal_binds=True, **options)
    with context.begin_transaction():
        context.execute(create_schema)
        context.run_migrations()
else:
    engine = local_engine()
    if engine.dialect.name != "postgresql":
        raise SystemExit("backend/.env에 DATABASE_URL이 없어요. SQLite 테이블은 서버를 켤 때 만들어져요.")
    with engine.connect() as connection:
        connection.execute(create_schema)
        connection.commit()
        context.configure(connection=connection, **options)
        with context.begin_transaction():
            context.run_migrations()
