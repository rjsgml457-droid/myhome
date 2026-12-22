from datetime import date, datetime, timedelta, timezone

KST = timezone(timedelta(hours=9))


def today() -> date:
    """한국 날짜. 서버가 어느 시간대에 있어도 축제 기간을 맞게 비교한다."""
    return datetime.now(KST).date()
