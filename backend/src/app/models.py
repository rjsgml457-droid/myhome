"""docs/DB_DESIGN.md의 테이블. 구조를 바꾸면 migrations에도 추가한다."""

from datetime import date, datetime

from sqlalchemy import BigInteger, DateTime, ForeignKey, Index, Integer, MetaData, SmallInteger, Text, func
from sqlalchemy.orm import DeclarativeBase, Mapped, mapped_column


class Base(DeclarativeBase):
    metadata = MetaData(schema="app")


class Tour(Base):
    __tablename__ = "tours"

    contentid: Mapped[str] = mapped_column(Text, primary_key=True)
    contenttypeid: Mapped[str] = mapped_column(Text)
    title: Mapped[str] = mapped_column(Text)
    addr1: Mapped[str] = mapped_column(Text, server_default="")
    tel: Mapped[str] = mapped_column(Text, server_default="")
    firstimage: Mapped[str] = mapped_column(Text, server_default="")
    overview: Mapped[str] = mapped_column(Text, server_default="")
    mapx: Mapped[float | None]
    mapy: Mapped[float | None]
    # 축제만 값이 있다.
    eventstartdate: Mapped[date | None]
    eventenddate: Mapped[date | None]


class Review(Base):
    __tablename__ = "reviews"

    # SQLite는 INTEGER 기본 키만 자동으로 늘어난다.
    id: Mapped[int] = mapped_column(BigInteger().with_variant(Integer, "sqlite"), primary_key=True)
    contentid: Mapped[str] = mapped_column(ForeignKey("app.tours.contentid", ondelete="RESTRICT"))
    nickname: Mapped[str] = mapped_column(Text, server_default="익명")
    password_hash: Mapped[str] = mapped_column(Text)
    rating: Mapped[int] = mapped_column(SmallInteger)
    body: Mapped[str] = mapped_column(Text)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now())
    updated_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True))
    # 신고로 숨긴 시각. 숨긴 글은 어디에도 내보내지 않는다.
    hidden_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True))


Index("reviews_contentid_id_idx", Review.contentid, Review.id.desc())


class Comment(Base):
    __tablename__ = "comments"

    id: Mapped[int] = mapped_column(BigInteger().with_variant(Integer, "sqlite"), primary_key=True)
    review_id: Mapped[int] = mapped_column(ForeignKey("app.reviews.id", ondelete="CASCADE"))
    nickname: Mapped[str] = mapped_column(Text, server_default="익명")
    password_hash: Mapped[str] = mapped_column(Text)
    body: Mapped[str] = mapped_column(Text)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now())
    hidden_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True))


Index("comments_review_id_id_idx", Comment.review_id, Comment.id)


class Report(Base):
    """후기나 댓글 하나에 대한 신고. 둘 중 하나의 id만 있다."""

    __tablename__ = "reports"

    id: Mapped[int] = mapped_column(BigInteger().with_variant(Integer, "sqlite"), primary_key=True)
    review_id: Mapped[int | None] = mapped_column(ForeignKey("app.reviews.id", ondelete="CASCADE"))
    comment_id: Mapped[int | None] = mapped_column(ForeignKey("app.comments.id", ondelete="CASCADE"))
    reason: Mapped[str] = mapped_column(Text)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now())


Index("reports_review_id_idx", Report.review_id)
Index("reports_comment_id_idx", Report.comment_id)


class RateLimit(Base):
    """횟수 제한 기록. key는 IP를 되돌릴 수 없게 바꾼 값이고, 시간이 지나면 지운다."""

    __tablename__ = "rate_limits"

    key: Mapped[str] = mapped_column(Text, primary_key=True)
    hits: Mapped[int]
    expires_at: Mapped[datetime] = mapped_column(DateTime(timezone=True))


Index("rate_limits_expires_at_idx", RateLimit.expires_at)
