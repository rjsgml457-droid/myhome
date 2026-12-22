import pytest
from fastapi import FastAPI
from fastapi.testclient import TestClient
from pydantic import ValidationError
from starlette.requests import Request

from app.config import Settings, settings
from app.frontend import add_frontend
from app.security import client_ip


@pytest.fixture
def site(tmp_path):
    (tmp_path / "assets").mkdir()
    (tmp_path / "index.html").write_text("<title>home</title>")
    (tmp_path / "assets" / "app-1.js").write_text("js")
    app = FastAPI()
    app.get("/api/ping")(lambda: "pong")
    add_frontend(app, tmp_path)
    return TestClient(app)


@pytest.mark.parametrize("path", ["/", "/favorites", "/place/126508"])
def test_pages_get_index(site, path):
    res = site.get(path)
    assert (res.status_code, res.text) == (200, "<title>home</title>")
    assert res.headers["cache-control"] == "no-cache"


def test_api_and_files(site):
    assert site.get("/api/ping").json() == "pong"
    assert "immutable" in site.get("/assets/app-1.js").headers["cache-control"]
    for path in ("/api/none", "/assets/old.js", "/missing.png", "/%2e%2e/secret.txt"):
        assert site.get(path).status_code == 404


def test_missing_build_fails(tmp_path):
    with pytest.raises(RuntimeError):
        add_frontend(FastAPI(), tmp_path)


def test_production_needs_database():
    with pytest.raises(ValidationError) as exc:
        Settings(_env_file=None, app_env="production", database_url="", database_password="top-secret")
    assert "top-secret" not in str(exc.value)


def ip_of(headers=(), host="10.0.0.1"):
    raw = [(k.lower().encode(), v.encode()) for k, v in dict(headers).items()]
    return client_ip(Request({"type": "http", "headers": raw, "client": (host, 1)}))


def test_client_ip(monkeypatch):
    header = {"CF-Connecting-IP": "203.0.113.7"}
    # 설정하지 않으면 헤더를 믿지 않는다.
    assert ip_of(header) == "10.0.0.1"
    monkeypatch.setattr(settings, "client_ip_header", "CF-Connecting-IP")
    assert ip_of(header) == "203.0.113.7"
    assert ip_of({"X-Forwarded-For": "1.2.3.4"}) == "10.0.0.1"
    assert ip_of({"CF-Connecting-IP": "2001:db8:1:2::5"}) == ip_of({"CF-Connecting-IP": "2001:db8:1:2:ffff::9"})
    assert ip_of({"CF-Connecting-IP": "2001:db8:1:3::5"}) != ip_of({"CF-Connecting-IP": "2001:db8:1:2::5"})
