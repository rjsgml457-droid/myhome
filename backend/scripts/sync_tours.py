"""한국관광공사 API에서 여행지를 받아 tours를 바꾼다.

실행: backend 폴더에서 .venv\\Scripts\\python -m scripts.sync_tours
한 번에 약 160번 호출하고, 호출 제한 때문에 2~3분 걸린다. 모두 받은 뒤에만 저장하므로, 중간에 실패하면 DB는 그대로다.
"""

import sys

from sqlalchemy import delete, select
from sqlalchemy.engine import Engine
from sqlalchemy.orm import Session

from app.clock import today
from app.config import settings
from app.db import engine
from app.models import Base, Review, Tour
from app.tour_api import TourApi, TourApiError, to_tour

AREAS = {"11": "서울", "26": "부산", "51": "강원", "50": "제주"}
TYPES = {"12": "관광지", "14": "문화시설", "39": "음식점"}
PER_GROUP = 10
# 최근 수정순 10곳에 들지 않아도 꼭 넣을 곳: 경복궁(검색창 예시)
ALWAYS = ("126508",)


def collect(api: TourApi) -> list[dict]:
    start = today().strftime("%Y%m%d")
    # arrange=Q: 대표 이미지가 있는 것만, 최근 수정순
    common = {"arrange": "Q", "numOfRows": PER_GROUP, "pageNo": 1}
    ids = list(ALWAYS)
    dates = {}
    for area, name in AREAS.items():
        counts = []
        for type_id, type_name in TYPES.items():
            found = api.get("areaBasedList2", lDongRegnCd=area, contentTypeId=type_id, **common)
            ids += [item["contentid"] for item in found]
            counts.append(f"{type_name} {len(found)}")
        # 지난 축제를 빼려고 축제는 행사 기능으로 받는다.
        found = api.get("searchFestival2", lDongRegnCd=area, eventStartDate=start, **common)
        ids += [item["contentid"] for item in found]
        for item in found:
            dates[item["contentid"]] = {k: item.get(k) for k in ("eventstartdate", "eventenddate")}
        counts.append(f"축제 {len(found)}")
        print(f"{name}: {', '.join(counts)}")

    ids = list(dict.fromkeys(ids))
    # 소개는 상세 기능에만 있어 한 곳씩 부른다.
    details = [api.get("detailCommon2", contentId=i) for i in ids]
    return [to_tour({**items[0], **dates.get(items[0]["contentid"], {})}) for items in details if items]


def replace_tours(target: Engine, tours: list[dict]) -> int:
    """새로 받은 곳을 넣고 나머지는 지운다. 후기가 달린 곳은 남긴다."""
    if not tours:
        raise TourApiError("받은 여행지가 없어 DB를 바꾸지 않았어요.")
    # PostgreSQL 테이블은 docs/DB_DESIGN.md의 SQL로 만든다. SQLite만 여기서 만든다.
    if target.dialect.name == "sqlite":
        Base.metadata.create_all(target)
    with Session(target) as session:
        for tour in tours:
            session.merge(Tour(**tour))
        session.flush()
        removed = session.execute(
            delete(Tour)
            .where(
                Tour.contentid.not_in([t["contentid"] for t in tours]),
                Tour.contentid.not_in(select(Review.contentid)),
            )
            .execution_options(synchronize_session=False)
        ).rowcount
        session.commit()
    return removed


def main() -> None:
    if not settings.tour_api_key.strip():
        sys.exit(".env.local에 TOUR_API_KEY가 없어요.")
    try:
        tours = collect(TourApi(settings.tour_api_key))
        removed = replace_tours(engine, tours)
    except TourApiError as exc:
        sys.exit(f"실패: {exc}")
    print(f"{engine.dialect.name}에 {len(tours)}곳을 저장하고, 예전 {removed}곳을 지웠어요.")


if __name__ == "__main__":
    main()
