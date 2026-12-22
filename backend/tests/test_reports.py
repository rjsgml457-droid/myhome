from fastapi.testclient import TestClient
from sqlalchemy import func, select
from sqlalchemy.orm import Session

from app.main import app
from app.models import Report

from .test_reviews import URL, write, write_comment


def report(url, visitor, reason="spam"):
    client = TestClient(app, client=(f"10.0.0.{visitor}", 1234))
    return client.post(f"{url}/report", json={"reason": reason})


def test_review_hidden_after_three_visitors(client):
    kept = write(client, rating=2).json()["id"]
    review_id = write(client, rating=5).json()["id"]
    url = f"/api/reviews/{review_id}"
    assert [report(url, n).json() for n in (1, 2)] == [{"hidden": False}] * 2
    assert len(client.get(URL).json()["items"]) == 2
    assert report(url, 3).json() == {"hidden": True}

    assert [r["id"] for r in client.get(URL).json()["items"]] == [kept]
    tour = client.get("/api/tours/126508").json()
    assert (tour["rating_avg"], tour["review_count"]) == (2, 1)
    # 숨긴 글은 주소를 알아도 읽거나 고칠 수 없다.
    assert report(url, 4).status_code == 404
    assert client.get(f"{url}/comments").status_code == 404
    assert client.patch(url, json={"password": "test-pass", "rating": 1, "body": "바꿈"}).status_code == 404


def test_same_visitor_counts_once(client):
    url = f"/api/reviews/{write(client).json()['id']}"
    assert report(url, 1).status_code == 200
    for _ in range(3):
        again = report(url, 1)
        assert (again.status_code, again.json()["message"]) == (429, "이미 신고한 글이에요.")
    assert len(client.get(URL).json()["items"]) == 1


def test_comment_hidden(client):
    review_id = write(client).json()["id"]
    ids = [write_comment(client, review_id).json()["id"] for _ in range(2)]
    for n in (1, 2, 3):
        assert report(f"/api/comments/{ids[0]}", n).status_code == 200
    listed = client.get(f"/api/reviews/{review_id}/comments").json()
    assert [c["id"] for c in listed["items"]] == [ids[1]]
    assert client.get(URL).json()["items"][0]["comment_count"] == 1
    assert client.post(f"/api/comments/{ids[0]}/delete", json={"password": "test-pass"}).status_code == 404


def test_bad_reports(client):
    url = f"/api/reviews/{write(client).json()['id']}"
    assert report(url, 1, reason="싫어요").status_code == 422
    assert report("/api/reviews/999", 1).status_code == 404
    assert report("/api/comments/999", 1).status_code == 404


def test_report_limit(client):
    urls = [f"/api/reviews/{write(client).json()['id']}" for _ in range(11)]
    assert [report(u, 1).status_code for u in urls] == [200] * 10 + [429]


def test_deleting_review_removes_reports(client, engine):
    review_id = write(client).json()["id"]
    comment_id = write_comment(client, review_id).json()["id"]
    report(f"/api/reviews/{review_id}", 1)
    report(f"/api/comments/{comment_id}", 1)
    client.post(f"/api/reviews/{review_id}/delete", json={"password": "test-pass"})
    with Session(engine) as session:
        assert session.scalar(select(func.count()).select_from(Report)) == 0
