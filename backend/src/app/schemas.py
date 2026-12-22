from datetime import date, datetime, timezone
from typing import Annotated, Literal

from pydantic import AfterValidator, BaseModel, Field, StringConstraints


class TourOut(BaseModel):
    contentid: str
    contenttypeid: str
    title: str
    addr1: str
    tel: str
    firstimage: str
    overview: str
    mapx: float | None
    mapy: float | None
    eventstartdate: date | None
    eventenddate: date | None
    rating_avg: float | None
    review_count: int


class TourList(BaseModel):
    items: list[TourOut]
    total: int


def no_nul(value: str) -> str:
    # PostgreSQL의 text에는 NUL 글자를 넣을 수 없다.
    if "\x00" in value:
        raise ValueError("쓸 수 없는 글자가 있어요.")
    return value


def as_utc(value: datetime) -> datetime:
    # SQLite는 시간대를 저장하지 않아 UTC라고 붙여 준다.
    return value if value.tzinfo else value.replace(tzinfo=timezone.utc)


Nickname = Annotated[
    str,
    StringConstraints(strip_whitespace=True, max_length=20),
    AfterValidator(no_nul),
    AfterValidator(lambda value: value or "익명"),
]
Password = Annotated[str, StringConstraints(min_length=4, max_length=64)]
ReviewBody = Annotated[
    str, StringConstraints(strip_whitespace=True, min_length=1, max_length=1000), AfterValidator(no_nul)
]
CommentBody = Annotated[
    str, StringConstraints(strip_whitespace=True, min_length=1, max_length=300), AfterValidator(no_nul)
]
Rating = Annotated[int, Field(ge=1, le=5)]
UtcTime = Annotated[datetime, AfterValidator(as_utc)]


class PasswordIn(BaseModel):
    password: Password


class ReviewEdit(PasswordIn):
    rating: Rating
    body: ReviewBody


class ReviewIn(ReviewEdit):
    nickname: Nickname = "익명"


class CommentIn(PasswordIn):
    nickname: Nickname = "익명"
    body: CommentBody


class ReviewOut(BaseModel):
    id: int
    contentid: str
    nickname: str
    rating: int
    body: str
    comment_count: int
    created_at: UtcTime
    updated_at: UtcTime | None


class ReviewList(BaseModel):
    items: list[ReviewOut]
    has_more: bool


class CommentOut(BaseModel):
    id: int
    review_id: int
    nickname: str
    body: str
    created_at: UtcTime


class CommentList(BaseModel):
    items: list[CommentOut]
    has_more: bool


class ReportIn(BaseModel):
    reason: Literal["spam", "abuse", "sexual", "privacy", "other"]


class ReportOut(BaseModel):
    hidden: bool
