from typing import Annotated

from fastapi import APIRouter, Depends, HTTPException, Path, Query, Request
from sqlalchemy import func, select
from sqlalchemy.orm import Session

from ..db import get_session
from ..models import Comment, Review, Tour
from ..schemas import PasswordIn, ReviewEdit, ReviewIn, ReviewList, ReviewOut
from ..security import check_password, check_write_limit, hash_password

router = APIRouter(prefix="/api", tags=["후기"])
SessionDep = Annotated[Session, Depends(get_session)]
MAX_ID = 2**63 - 1
PostId = Annotated[int, Path(ge=1, le=MAX_ID)]


def reviews_with_count():
    comment_count = (
        select(func.count())
        .select_from(Comment)
        .where(Comment.review_id == Review.id, Comment.hidden_at.is_(None))
        .scalar_subquery()
    )
    # password_hash가 섞이지 않게 내보낼 컬럼만 고른다.
    return select(
        Review.id,
        Review.contentid,
        Review.nickname,
        Review.rating,
        Review.body,
        Review.created_at,
        Review.updated_at,
        comment_count.label("comment_count"),
    )


def read_review(session: Session, review_id: int) -> ReviewOut:
    row = session.execute(reviews_with_count().where(Review.id == review_id)).mappings().one()
    return ReviewOut(**row)


def find_review(session: Session, review_id: int) -> Review:
    review = session.get(Review, review_id)
    if review is None or review.hidden_at is not None:
        raise HTTPException(404, "후기를 찾을 수 없어요. 이미 지워졌을 수 있어요.")
    return review


def check_tour(session: Session, contentid: str) -> None:
    if session.get(Tour, contentid) is None:
        raise HTTPException(404, "여행지를 찾을 수 없어요.")


@router.get("/tours/{contentid}/reviews", summary="후기 목록, 최신순")
def list_reviews(
    contentid: str,
    session: SessionDep,
    limit: Annotated[int, Query(ge=1, le=50)] = 20,
    before_id: Annotated[int | None, Query(ge=1, le=MAX_ID)] = None,
) -> ReviewList:
    check_tour(session, contentid)
    query = reviews_with_count().where(Review.contentid == contentid, Review.hidden_at.is_(None))
    if before_id is not None:
        query = query.where(Review.id < before_id)
    # 한 개를 더 읽어 다음 글이 있는지 안다.
    rows = session.execute(query.order_by(Review.id.desc()).limit(limit + 1)).mappings().all()
    return ReviewList(items=[ReviewOut(**r) for r in rows[:limit]], has_more=len(rows) > limit)


@router.post("/tours/{contentid}/reviews", status_code=201, summary="후기 쓰기")
def create_review(contentid: str, data: ReviewIn, request: Request, session: SessionDep) -> ReviewOut:
    check_tour(session, contentid)
    check_write_limit(session, request)
    review = Review(
        contentid=contentid,
        nickname=data.nickname,
        password_hash=hash_password(session, data.password),
        rating=data.rating,
        body=data.body,
    )
    session.add(review)
    session.commit()
    return read_review(session, review.id)


@router.patch("/reviews/{review_id}", summary="후기 수정")
def edit_review(review_id: PostId, data: ReviewEdit, request: Request, session: SessionDep) -> ReviewOut:
    review = find_review(session, review_id)
    check_password(session, request, "review", review_id, data.password, review.password_hash)
    review.rating = data.rating
    review.body = data.body
    review.updated_at = func.now()
    session.commit()
    return read_review(session, review_id)


@router.post("/reviews/{review_id}/delete", status_code=204, summary="후기와 달린 댓글 삭제")
def delete_review(review_id: PostId, data: PasswordIn, request: Request, session: SessionDep) -> None:
    review = find_review(session, review_id)
    check_password(session, request, "review", review_id, data.password, review.password_hash)
    session.delete(review)
    session.commit()
