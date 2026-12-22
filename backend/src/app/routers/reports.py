from fastapi import APIRouter, HTTPException, Request
from sqlalchemy import func, select
from sqlalchemy.orm import Session

from ..models import Comment, Report, Review
from ..schemas import ReportIn, ReportOut
from ..security import check_report_limit
from .reviews import PostId, SessionDep

router = APIRouter(prefix="/api", tags=["신고"])

# 서로 다른 방문자가 이만큼 신고하면 숨긴다. 지우지는 않아서 되돌릴 수 있다.
HIDE_AFTER = 3


def find_post(session: Session, model: type[Review | Comment], post_id: int, **options) -> Review | Comment:
    post = session.get(model, post_id, **options)
    if post is None or post.hidden_at is not None:
        raise HTTPException(404, "글을 찾을 수 없어요. 이미 지워졌을 수 있어요.")
    return post


def report(session: Session, request: Request, model: type[Review | Comment], post_id: int, reason: str) -> ReportOut:
    find_post(session, model, post_id)
    check_report_limit(session, request, model.__tablename__, post_id)
    # 글을 잠가, 동시에 온 신고도 빠짐없이 센다.
    post = find_post(session, model, post_id, with_for_update=True, populate_existing=True)

    column = Report.review_id if model is Review else Report.comment_id
    session.add(Report(**{column.key: post_id}, reason=reason))
    session.flush()
    count = session.scalar(select(func.count()).select_from(Report).where(column == post_id))
    hidden = count >= HIDE_AFTER
    if hidden:
        post.hidden_at = func.now()
    session.commit()
    return ReportOut(hidden=hidden)


@router.post("/reviews/{review_id}/report", summary="후기 신고")
def report_review(review_id: PostId, data: ReportIn, request: Request, session: SessionDep) -> ReportOut:
    return report(session, request, Review, review_id, data.reason)


@router.post("/comments/{comment_id}/report", summary="댓글 신고")
def report_comment(comment_id: PostId, data: ReportIn, request: Request, session: SessionDep) -> ReportOut:
    return report(session, request, Comment, comment_id, data.reason)
