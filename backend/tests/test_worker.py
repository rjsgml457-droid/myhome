"""Cloudflare Workers에서만 달라지는 부분."""

from datetime import datetime, timedelta, timezone
from types import SimpleNamespace

import pytest
from fastapi import HTTPException
from sqlalchemy import select
from sqlalchemy.exc import DBAPIError
from sqlalchemy.orm import Session
from starlette.requests import Request

from app.main import is_bad_value
from app.models import RateLimit
from app.security import Limiter, client_ip, hash_password, verify_password, write_limiter

WORKER = SimpleNamespace(LIMIT_SECRET="test")


def request(headers=(), env=WORKER):
    raw = [(k.lower().encode(), v.encode()) for k, v in dict(headers).items()]
    scope = {"type": "http", "headers": raw, "client": ("10.0.0.1", 1)}
    return Request(scope if env is None else {**scope, "env": env})


def test_client_ip():
    header = {"CF-Connecting-IP": "203.0.113.7"}
    assert client_ip(request(header)) == "203.0.113.7"
    # 내 PC에서는 누구나 꾸밀 수 있는 헤더라 믿지 않는다.
    assert client_ip(request(header, env=None)) == "10.0.0.1"
    assert client_ip(request({"X-Forwarded-For": "1.2.3.4"})) == "10.0.0.1"
    v6 = [client_ip(request({"CF-Connecting-IP": ip})) for ip in ("2001:db8:1:2::5", "2001:db8:1:2:f::9", "2001:db8:1:3::5")]
    assert v6[0] == v6[1] != v6[2]


def test_key_hides_ip_and_needs_secret():
    header = {"CF-Connecting-IP": "203.0.113.7"}
    key = write_limiter.key(request(header))
    assert len(key) == 64 and "203.0.113.7" not in key
    assert key != write_limiter.key(request(header, env=SimpleNamespace(LIMIT_SECRET="other")))
    with pytest.raises(RuntimeError):
        write_limiter.key(request(header, env=SimpleNamespace()))


def test_limit_expires(engine):
    limiter = Limiter("test", 2, 60, "그만")
    with Session(engine) as session:
        limiter.hit(session, "a")
        limiter.hit(session, "a")
        limiter.hit(session, "b")
        with pytest.raises(HTTPException):
            limiter.hit(session, "a")
        for row in session.scalars(select(RateLimit)):
            row.expires_at = datetime.now(timezone.utc) - timedelta(seconds=1)
        session.commit()
        limiter.hit(session, "a")
        # 시간이 지난 b의 기록도 함께 지워진다.
        assert session.scalars(select(RateLimit.key)).all() == ["a"]


def test_password(engine):
    with Session(engine) as session:
        saved = hash_password(session, "비밀번호")
        assert saved != hash_password(session, "비밀번호")
        assert verify_password(session, "비밀번호", saved)
        assert not verify_password(session, "비밀번호1", saved)


def test_bad_value_codes():
    assert is_bad_value(DBAPIError("", {}, Exception({"C": "22021"})))
    assert not is_bad_value(DBAPIError("", {}, Exception({"C": "57P01"})))
    assert not is_bad_value(DBAPIError("", {}, Exception("network error")))
