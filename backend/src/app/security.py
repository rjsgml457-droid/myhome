"""글 비밀번호와 횟수 제한. Workers는 여러 곳에서 동시에 떠서 횟수를 DB에서 센다."""

import hashlib
import hmac
import ipaddress
import os
from datetime import datetime, timedelta, timezone

from fastapi import HTTPException, Request
from sqlalchemy import delete, func, select
from sqlalchemy.dialects import postgresql, sqlite
from sqlalchemy.orm import Session

from .models import RateLimit

BCRYPT_COST = 10


def is_sqlite(session: Session) -> bool:
    return session.get_bind().dialect.name == "sqlite"


def digest(password: str) -> str:
    # bcrypt는 72바이트까지만 읽어 긴 한글 비밀번호의 뒤쪽을 무시한다. 길이를 64글자로 맞춘다.
    return hashlib.sha256(password.encode()).hexdigest()


def scrypt(password: str, salt: bytes) -> str:
    return f"{salt.hex()}${hashlib.scrypt(password.encode(), salt=salt, n=2**14, r=8, p=1).hex()}"


def hash_password(session: Session, password: str) -> str:
    """무거운 계산은 DB의 pgcrypto(bcrypt)가 한다. Workers 무료 요금제는 계산 시간이 아주 짧다."""
    if is_sqlite(session):
        return scrypt(password, os.urandom(16))
    return session.scalar(select(func.extensions.crypt(digest(password), func.extensions.gen_salt("bf", BCRYPT_COST))))


def verify_password(session: Session, password: str, password_hash: str) -> bool:
    if is_sqlite(session):
        found = scrypt(password, bytes.fromhex(password_hash.split("$")[0]))
    else:
        found = session.scalar(select(func.extensions.crypt(digest(password), password_hash)))
    return hmac.compare_digest(found, password_hash)


class Limiter:
    """같은 key가 seconds 동안 limit번을 넘으면 429를 낸다. 시간은 첫 번째부터 잰다."""

    def __init__(self, name: str, limit: int, seconds: int, message: str):
        self.name, self.limit, self.seconds, self.message = name, limit, seconds, message

    def key(self, request: Request, *parts) -> str:
        # IP는 저장하지 않는다. 비밀 값과 섞어 되돌릴 수 없게 바꾼 값만 저장한다.
        text = "|".join(map(str, (self.name, client_ip(request), *parts)))
        return hmac.new(limit_secret(request), text.encode(), hashlib.sha256).hexdigest()

    def hit(self, session: Session, key: str) -> None:
        now = datetime.now(timezone.utc)
        # 시간이 지난 기록은 지운다. 다른 요청이 지우는 중인 줄은 건너뛴다.
        expired = select(RateLimit.key).where(RateLimit.expires_at <= now).with_for_update(skip_locked=True)
        session.execute(
            delete(RateLimit).where(RateLimit.key.in_(expired)).execution_options(synchronize_session=False)
        )
        # 더하기와 읽기를 한 번에 해서, 동시에 온 요청도 빠짐없이 센다.
        insert = (sqlite if is_sqlite(session) else postgresql).insert
        count = session.scalar(
            insert(RateLimit)
            .values(key=key, hits=1, expires_at=now + timedelta(seconds=self.seconds))
            .on_conflict_do_update(index_elements=[RateLimit.key], set_={"hits": RateLimit.hits + 1})
            .returning(RateLimit.hits)
        )
        # 뒤에서 요청이 거절돼도 횟수는 남도록 바로 저장한다.
        session.commit()
        if count > self.limit:
            raise HTTPException(429, self.message)

    def reset(self, session: Session, key: str) -> None:
        session.execute(delete(RateLimit).where(RateLimit.key == key))
        session.commit()


write_limiter = Limiter("write", 5, 60, "글을 너무 자주 쓰고 있어요. 1분 뒤에 다시 써 주세요.")
password_limiter = Limiter("password", 5, 600, "비밀번호를 여러 번 틀렸어요. 10분 뒤에 다시 시도해 주세요.")
report_limiter = Limiter("report", 10, 600, "신고를 너무 자주 하고 있어요. 10분 뒤에 다시 시도해 주세요.")
same_report_limiter = Limiter("same_report", 1, 24 * 60 * 60, "이미 신고한 글이에요.")


def limit_secret(request: Request) -> bytes:
    env = request.scope.get("env")
    if env is None:
        return b"local"
    secret = getattr(env, "LIMIT_SECRET", None)
    if not secret:
        raise RuntimeError("Workers에 LIMIT_SECRET이 없어요.")
    return str(secret).encode()


def client_ip(request: Request) -> str:
    # Workers에서는 Cloudflare가 적어 주는 헤더를 쓴다. 내 PC에서는 누구나 꾸밀 수 있어 믿지 않는다.
    value = request.headers.get("CF-Connecting-IP", "") if request.scope.get("env") is not None else ""
    if not value:
        value = request.client.host if request.client else ""
    try:
        ip = ipaddress.ip_address(value.strip())
    except ValueError:
        return value
    if ip.version == 6:
        # IPv6는 한 사람이 뒤쪽 64비트를 마음대로 바꿀 수 있어 앞부분으로만 구분한다.
        return str(ipaddress.ip_network((ip, 64), strict=False))
    return str(ip)


def check_write_limit(session: Session, request: Request) -> None:
    write_limiter.hit(session, write_limiter.key(request))


def check_password(
    session: Session, request: Request, kind: str, post_id: int, password: str, password_hash: str
) -> None:
    key = password_limiter.key(request, kind, post_id)
    # 확인하기 전에 세어야, 한꺼번에 여러 번 보내서 제한을 넘기지 못한다.
    password_limiter.hit(session, key)
    if not verify_password(session, password, password_hash):
        raise HTTPException(403, "비밀번호가 달라요.")
    password_limiter.reset(session, key)


def check_report_limit(session: Session, request: Request, kind: str, post_id: int) -> None:
    report_limiter.hit(session, report_limiter.key(request))
    same_report_limiter.hit(session, same_report_limiter.key(request, kind, post_id))
