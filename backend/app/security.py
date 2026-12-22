"""글 비밀번호와 횟수 제한. 횟수는 서버 메모리에만 두므로 서버를 여러 대로 늘리면 저장 방식을 바꿔야 한다."""

import ipaddress
import time
from collections import deque
from collections.abc import Hashable
from threading import BoundedSemaphore, Lock

from argon2 import PasswordHasher
from argon2.exceptions import VerifyMismatchError
from fastapi import HTTPException, Request

from .config import settings

hasher = PasswordHasher()
# 해시 하나에 메모리를 64MB 쓴다. 작은 서버가 버티도록 한 번에 2개까지만 계산한다.
hash_slots = BoundedSemaphore(2)


def hash_password(password: str) -> str:
    with hash_slots:
        return hasher.hash(password)


class Limiter:
    """같은 key가 seconds 동안 limit번을 넘으면 429를 낸다."""

    def __init__(self, limit: int, seconds: float, message: str):
        self.limit, self.seconds, self.message = limit, seconds, message
        self.hits: dict[Hashable, deque[float]] = {}
        self.lock = Lock()

    def hit(self, key: Hashable) -> None:
        now = time.monotonic()
        with self.lock:
            # 오래된 기록을 지워 메모리가 계속 늘지 않게 한다.
            for old in [k for k, times in self.hits.items() if times[-1] <= now - self.seconds]:
                del self.hits[old]
            times = self.hits.setdefault(key, deque())
            while times and times[0] <= now - self.seconds:
                times.popleft()
            if len(times) >= self.limit:
                raise HTTPException(429, self.message)
            times.append(now)

    def reset(self, key: Hashable) -> None:
        with self.lock:
            self.hits.pop(key, None)


write_limiter = Limiter(5, 60, "글을 너무 자주 쓰고 있어요. 1분 뒤에 다시 써 주세요.")
password_limiter = Limiter(5, 600, "비밀번호를 여러 번 틀렸어요. 10분 뒤에 다시 시도해 주세요.")

report_limiter = Limiter(10, 600, "신고를 너무 자주 하고 있어요. 10분 뒤에 다시 시도해 주세요.")
same_report_limiter = Limiter(1, 24 * 60 * 60, "이미 신고한 글이에요.")


def client_ip(request: Request) -> str:
    value = request.headers.get(settings.client_ip_header, "") if settings.client_ip_header else ""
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


def check_write_limit(request: Request) -> None:
    write_limiter.hit(client_ip(request))


def check_password(request: Request, kind: str, post_id: int, password: str, password_hash: str) -> None:
    key = (client_ip(request), kind, post_id)
    # 확인하기 전에 세어야, 한꺼번에 여러 번 보내서 제한을 넘기지 못한다.
    password_limiter.hit(key)
    try:
        with hash_slots:
            hasher.verify(password_hash, password)
    except VerifyMismatchError:
        raise HTTPException(403, "비밀번호가 달라요.") from None
    password_limiter.reset(key)


def check_report_limit(request: Request, kind: str, post_id: int) -> None:
    ip = client_ip(request)
    report_limiter.hit(ip)
    same_report_limiter.hit((ip, kind, post_id))
