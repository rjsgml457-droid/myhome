from pydantic import BaseModel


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
    rating_avg: float | None
    review_count: int


class TourList(BaseModel):
    items: list[TourOut]
    total: int
