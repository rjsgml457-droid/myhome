from typing import Annotated

from fastapi import APIRouter, HTTPException, Query, Request
from sqlalchemy import select

from ..models import Comment
from ..schemas import CommentIn, CommentList, CommentOut, PasswordIn
from ..security import check_password, check_write_limit, hash_password
from .reviews import MAX_ID, PostId, SessionDep, find_review

router = APIRouter(prefix="/api", tags=["댓글"])


def to_out(comment: Comment) -> CommentOut:
    return CommentOut.model_validate(comment, from_attributes=True)


@router.get("/reviews/{review_id}/comments", summary="댓글 목록, 오래된 순")
def list_comments(
    review_id: PostId,
    session: SessionDep,
    limit: Annotated[int, Query(ge=1, le=100)] = 50,
    after_id: Annotated[int, Query(ge=0, le=MAX_ID)] = 0,
) -> CommentList:
    find_review(session, review_id)
    rows = session.scalars(
        select(Comment)
        .where(Comment.review_id == review_id, Comment.id > after_id, Comment.hidden_at.is_(None))
        .order_by(Comment.id)
        .limit(limit + 1)
    ).all()
    return CommentList(items=[to_out(c) for c in rows[:limit]], has_more=len(rows) > limit)


@router.post("/reviews/{review_id}/comments", status_code=201, summary="댓글 쓰기")
def create_comment(review_id: PostId, data: CommentIn, request: Request, session: SessionDep) -> CommentOut:
    find_review(session, review_id)
    check_write_limit(session, request)
    comment = Comment(
        review_id=review_id,
        nickname=data.nickname,
        password_hash=hash_password(session, data.password),
        body=data.body,
    )
    session.add(comment)
    session.commit()
    return to_out(comment)


@router.post("/comments/{comment_id}/delete", status_code=204, summary="댓글 삭제")
def delete_comment(comment_id: PostId, data: PasswordIn, request: Request, session: SessionDep) -> None:
    comment = session.get(Comment, comment_id)
    if comment is None or comment.hidden_at is not None:
        raise HTTPException(404, "댓글을 찾을 수 없어요. 이미 지워졌을 수 있어요.")
    check_password(session, request, "comment", comment_id, data.password, comment.password_hash)
    session.delete(comment)
    session.commit()
