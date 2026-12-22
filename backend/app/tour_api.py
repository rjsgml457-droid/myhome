"""한국관광공사 국문 관광정보 서비스(KorService2) 호출."""

import html
import re
import time
from datetime import date, datetime
from urllib.parse import unquote

import httpx

BASE_URL = "https://apis.data.go.kr/B551011/KorService2"
TEXT_FIELDS = ("contentid", "contenttypeid", "title", "addr1", "tel", "firstimage", "overview")


# 기능마다 하루 1,000회와 별개로 짧은 시간에 50회까지만 부를 수 있고, 1분 안에 풀린다
# (2026-12-22 응답 헤더로 확인). 걸리면 WAIT초씩 기다렸다가 이어서 부른다.
WAIT = 15
MAX_WAITS = 6


class TourApiError(Exception):
    """인증키가 든 주소를 담지 않는다. 로그에 그대로 남겨도 된다."""


class RateLimited(TourApiError):
    """짧은 시간의 호출 제한(코드 23). 잠시 기다리면 풀린다."""


def parse_items(data: dict) -> list[dict]:
    gateway = data.get("OpenAPI_ServiceResponse", {}).get("cmmMsgHeader")
    if gateway:
        error = RateLimited if gateway.get("returnReasonCode") == "23" else TourApiError
        raise error(f"{gateway.get('returnReasonCode')} {gateway.get('errMsg')}")
    response = data.get("response", data)
    header = response.get("header", response)
    if header.get("resultCode") != "0000":
        raise TourApiError(f"{header.get('resultCode')} {header.get('resultMsg')}")
    # 결과가 0건이면 items가 빈 문자열, 1건이면 item이 객체로 올 수 있다.
    items = response["body"].get("items") or {}
    item = items.get("item") or []
    return item if isinstance(item, list) else [item]


def clean_text(value: str | None) -> str:
    text = re.sub(r"<br\s*/?>", "\n", value or "", flags=re.IGNORECASE)
    return html.unescape(re.sub(r"</?[a-zA-Z][^>]*>", "", text)).strip()


def to_date(value: str | None) -> date | None:
    try:
        return datetime.strptime(value or "", "%Y%m%d").date()
    except ValueError:
        return None


def to_tour(item: dict) -> dict:
    """API 항목을 tours 테이블의 값으로 바꾼다. 축제 날짜는 searchFestival2에만 있다."""
    tour = {name: clean_text(item.get(name)) for name in TEXT_FIELDS}
    for name in ("mapx", "mapy"):
        # 좌표가 없으면 빈 값이나 0으로 온다.
        tour[name] = float(item.get(name) or 0) or None
    for name in ("eventstartdate", "eventenddate"):
        tour[name] = to_date(item.get(name))
    return tour


class TourApi:
    def __init__(self, key: str, client: httpx.Client | None = None):
        # 포털이 주는 인코딩된 키와 디코딩된 키를 모두 받는다.
        self._key = unquote(key.strip())
        self._client = client or httpx.Client(timeout=20)

    def get(self, operation: str, **params) -> list[dict]:
        query = {
            "serviceKey": self._key,
            "MobileOS": "ETC",
            "MobileApp": "myhome",
            "_type": "json",
            **params,
        }
        failures = waits = 0
        while failures < 3 and waits <= MAX_WAITS:
            try:
                res = self._client.get(f"{BASE_URL}/{operation}", params=query)
            except httpx.TransportError as exc:
                reason = type(exc).__name__
                failures += 1
                time.sleep(failures)
                continue
            if res.status_code >= 500:
                reason = f"HTTP {res.status_code}"
                failures += 1
                time.sleep(failures)
                continue
            try:
                data = res.json()
            except ValueError:
                raise TourApiError(f"{operation}: JSON이 아닌 응답 (HTTP {res.status_code})") from None
            try:
                return parse_items(data)
            except RateLimited as exc:
                reason = str(exc)
                waits += 1
                time.sleep(WAIT)
        raise TourApiError(f"{operation}: 여러 번 시도했지만 실패 ({reason})")
