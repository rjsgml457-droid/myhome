import json
from pathlib import Path

import httpx
import pytest
from fastapi.testclient import TestClient
from sqlalchemy.orm import Session
from sqlalchemy.pool import StaticPool

from app.db import get_session, make_engine
from app.main import app
from app.models import Review
from app.tour_api import TourApi, TourApiError, to_tour
from scripts.sync_tours import replace_tours

MOCK = json.loads(Path(__file__).with_name("mockTours.json").read_text(encoding="utf-8"))["items"]
TOURS = [to_tour(item) for item in MOCK]


@pytest.fixture
def engine():
    engine = make_engine(
        "sqlite://", poolclass=StaticPool, connect_args={"check_same_thread": False}
    )
    replace_tours(engine, TOURS)
    return engine


@pytest.fixture
def client(engine):
    def override():
        with Session(engine) as session:
            yield session

    app.dependency_overrides[get_session] = override
    yield TestClient(app)
    app.dependency_overrides.clear()


def titles(client, **params):
    return [t["title"] for t in client.get("/api/tours", params=params).json()["items"]]


def test_list_all(client):
    data = client.get("/api/tours").json()
    assert data["total"] == len(data["items"]) == 12
    assert data["items"][0]["rating_avg"] is None
    assert data["items"][0]["review_count"] == 0


def add_review(engine, contentid, rating=5):
    with Session(engine) as session:
        session.add(Review(contentid=contentid, password_hash="secret", rating=rating, body="좋아요"))
        session.commit()


def test_replace_removes_old_but_keeps_reviewed(client, engine):
    add_review(engine, "126510")
    assert replace_tours(engine, TOURS[:2]) == 9
    assert titles(client) == ["경복궁", "광장시장", "국립중앙박물관"]


def test_empty_result_does_not_wipe(client, engine):
    with pytest.raises(TourApiError):
        replace_tours(engine, [])
    assert client.get("/api/tours").json()["total"] == 12


def fake_api(status, payload):
    transport = httpx.MockTransport(lambda _: httpx.Response(status, json=payload))
    return TourApi("SECRET%2BKEY", httpx.Client(transport=transport))


def test_api_item_shapes():
    def body(items):
        return {"response": {"header": {"resultCode": "0000"}, "body": {"items": items}}}

    assert fake_api(200, body("")).get("x") == []
    assert fake_api(200, body({"item": {"a": 1}})).get("x") == [{"a": 1}]


def test_api_waits_when_rate_limited(monkeypatch):
    waited = []
    monkeypatch.setattr("app.tour_api.time.sleep", waited.append)
    limited = {"OpenAPI_ServiceResponse": {"cmmMsgHeader": {"returnReasonCode": "23"}}}
    ok = {"response": {"header": {"resultCode": "0000"}, "body": {"items": {"item": [{"a": 1}]}}}}
    responses = iter([httpx.Response(429, json=limited), httpx.Response(200, json=ok)])
    api = TourApi("KEY", httpx.Client(transport=httpx.MockTransport(lambda _: next(responses))))
    assert api.get("x") == [{"a": 1}]
    assert len(waited) == 1


def test_api_error_hides_key():
    payload = {"OpenAPI_ServiceResponse": {"cmmMsgHeader": {"returnReasonCode": "30", "errMsg": "NOT_REGISTERED"}}}
    with pytest.raises(TourApiError, match="30 NOT_REGISTERED") as exc:
        fake_api(403, payload).get("x")
    assert "SECRET" not in str(exc.value)


def test_to_tour_cleans_text():
    tour = to_tour({**MOCK[0], "overview": "하나<br />둘 &amp; <b>셋</b> 3 < 5", "mapx": "", "tel": None})
    assert tour["overview"] == "하나\n둘 & 셋 3 < 5"
    assert (tour["mapx"], tour["tel"]) == (None, "")


def test_search(client):
    assert titles(client, q=" 시장 ") == ["광장시장", "자갈치시장"]
    assert titles(client, q="속초") == []
    assert titles(client, q="%") == titles(client, q="_") == []


def test_ids_and_paging(client):
    assert titles(client, ids="126508,999") == ["경복궁"]
    assert titles(client, ids="") == []
    data = client.get("/api/tours", params={"limit": 5, "offset": 10}).json()
    assert (len(data["items"]), data["total"]) == (2, 12)


def test_rating(client, engine):
    for rating in (5, 4, 4):
        add_review(engine, "126508", rating)
    res = client.get("/api/tours/126508")
    assert (res.json()["rating_avg"], res.json()["review_count"]) == (4.3, 3)
    assert "secret" not in res.text


def test_errors_share_one_shape(client):
    missing = client.get("/api/tours/999")
    invalid = client.get("/api/tours", params={"limit": 0})
    assert (missing.status_code, missing.json()["code"]) == (404, "not_found")
    assert (invalid.status_code, invalid.json()["code"]) == (422, "invalid_input")
    assert set(missing.json()) == set(invalid.json()) == {"code", "message"}
