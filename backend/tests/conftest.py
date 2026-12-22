import json
from pathlib import Path

import pytest
from fastapi.testclient import TestClient
from sqlalchemy.orm import Session
from sqlalchemy.pool import StaticPool

from app.db import get_session, make_engine
from app.main import app
from app.security import password_limiter, report_limiter, same_report_limiter, write_limiter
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
        with Session(engine) as session:
            yield session

    for limiter in (write_limiter, password_limiter, report_limiter, same_report_limiter):
        limiter.hits.clear()
    app.dependency_overrides[get_session] = override
    yield TestClient(app)
    app.dependency_overrides.clear()
