import json
from pathlib import Path

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import delete
from sqlalchemy.orm import Session
from sqlalchemy.pool import StaticPool

from app.db import get_session, make_engine
from app.main import app
from app.models import RateLimit
from app.tour_api import to_tour
from scripts.sync_tours import replace_tours

MOCK = json.loads(Path(__file__).with_name("mockTours.json").read_text(encoding="utf-8"))["items"]
TOURS = [to_tour(item) for item in MOCK]


@pytest.fixture
def engine():
    engine = make_engine("sqlite://", poolclass=StaticPool, connect_args={"check_same_thread": False})
    replace_tours(engine, TOURS)
    return engine


@pytest.fixture
def client(engine):
    def override():
        with Session(engine, expire_on_commit=False) as session:
            yield session

    app.dependency_overrides[get_session] = override
    client = TestClient(app)

    def clear_limits():
        with Session(engine) as session:
            session.execute(delete(RateLimit))
            session.commit()

    client.clear_limits = clear_limits
    yield client
    app.dependency_overrides.clear()
