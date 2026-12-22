from typing import Annotated

from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy import func, or_, select
from sqlalchemy.orm import Session

from ..clock import today
from ..db import get_session
from ..models import Review, Tour
from ..schemas import TourList, TourOut

router = APIRouter(prefix="/api/tours", tags=["여행지"])
SessionDep = Annotated[Session, Depends(get_session)]

MAX_IDS = 100


def tours_with_rating():
    stats = (
        select(
            Review.contentid,
            func.avg(Review.rating).label("rating_avg"),
            func.count().label("review_count"),
        )
        .where(Review.hidden_at.is_(None))
        .group_by(Review.contentid)
        .subquery()
    )
    return select(
        *Tour.__table__.columns,
        stats.c.rating_avg,
        func.coalesce(stats.c.review_count, 0).label("review_count"),
    ).outerjoin(stats, stats.c.contentid == Tour.contentid)


def to_out(row) -> TourOut:
    data = dict(row)
    if data["rating_avg"] is not None:
        data["rating_avg"] = round(float(data["rating_avg"]), 1)
    return TourOut(**data)


@router.get("", summary="여행지 목록과 이름 검색")
def list_tours(
    session: SessionDep,
    q: str = "",
    ids: Annotated[str | None, Query(description="쉼표로 구분한 contentid")] = None,
    limit: Annotated[int, Query(ge=1, le=200)] = 50,
    offset: Annotated[int, Query(ge=0)] = 0,
) -> TourList:
    conditions = []
    if keyword := q.strip():
        # autoescape: 검색어의 %와 _도 글자 그대로 찾는다.
        conditions.append(Tour.title.icontains(keyword, autoescape=True))
    if ids is not None:
        id_list = [i.strip() for i in ids.split(",") if i.strip()]
        if len(id_list) > MAX_IDS:
            raise HTTPException(422, f"ids는 {MAX_IDS}개까지 넣을 수 있어요.")
        conditions.append(Tour.contentid.in_(id_list))
    else:
        # 끝난 축제는 둘러보기와 검색에서 뺀다. 찜 목록(ids)에서는 사라지지 않게 그대로 준다.
        conditions.append(or_(Tour.eventenddate.is_(None), Tour.eventenddate >= today()))

    total = session.scalar(select(func.count()).select_from(Tour).where(*conditions))
    rows = session.execute(
        tours_with_rating()
        .where(*conditions)
        .order_by(Tour.title, Tour.contentid)
        .limit(limit)
        .offset(offset)
    ).mappings()
    return TourList(items=[to_out(r) for r in rows], total=total)


@router.get("/{contentid}", summary="여행지 상세")
def get_tour(contentid: str, session: SessionDep) -> TourOut:
    row = session.execute(tours_with_rating().where(Tour.contentid == contentid)).mappings().first()
    if row is None:
        raise HTTPException(404, "여행지를 찾을 수 없어요.")
    return to_out(row)
