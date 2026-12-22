import pytest

from app.config import Settings
from app.security import write_limiter

URL = "/api/tours/126508/reviews"
REVIEW = {"nickname": " 여행자 ", "password": "test-pass", "rating": 4, "body": " 좋아요 "}


def write(client, url=URL, **changes):
    # 도배 제한은 따로 시험한다.
    write_limiter.hits.clear()
    return client.post(url, json={**REVIEW, **changes})


def write_comment(client, review_id, **changes):
    data = {"password": "test-pass", "body": "저도요", **changes}
    write_limiter.hits.clear()
    return client.post(f"/api/reviews/{review_id}/comments", json=data)


def test_write_and_list(client):
    res = write(client)
    assert res.status_code == 201
    review = res.json()
    assert (review["nickname"], review["body"], review["rating"]) == ("여행자", "좋아요", 4)
    assert (review["comment_count"], review["updated_at"]) == (0, None)
    assert review["created_at"].endswith("Z")
    assert write(client, nickname="  ").json()["nickname"] == "익명"

    listed = client.get(URL)
    assert [r["nickname"] for r in listed.json()["items"]] == ["익명", "여행자"]
    assert "password" not in res.text + listed.text and "argon2" not in res.text + listed.text
    tour = client.get("/api/tours/126508").json()
    assert (tour["rating_avg"], tour["review_count"]) == (4, 2)


@pytest.mark.parametrize(
    "changes",
    [
        {"rating": 0},
        {"rating": 6},
        {"body": " \n "},
        {"body": "가" * 1001},
        {"body": "a\x00b"},
        {"nickname": "가" * 21},
        {"password": "123"},
        {"password": "1" * 65},
    ],
)
def test_rejects_bad_input(client, changes):
    res = write(client, **changes)
    assert (res.status_code, res.json()["code"]) == (422, "invalid_input")
    assert client.get(URL).json()["items"] == []


def test_paging(client):
    ids = [write(client, body=str(i)).json()["id"] for i in range(5)]
    first = client.get(URL, params={"limit": 3}).json()
    rest = client.get(URL, params={"limit": 3, "before_id": first["items"][-1]["id"]}).json()
    assert [r["id"] for r in first["items"] + rest["items"]] == ids[::-1]
    assert (first["has_more"], rest["has_more"]) == (True, False)


def test_edit(client):
    url = f"/api/reviews/{write(client).json()['id']}"
    wrong = client.patch(url, json={"password": "wrong", "rating": 1, "body": "바꿈"})
    assert (wrong.status_code, wrong.json()["code"]) == (403, "wrong_password")
    edited = client.patch(url, json={"password": "test-pass", "rating": 1, "body": "바꿈"}).json()
    assert (edited["rating"], edited["body"], edited["nickname"]) == (1, "바꿈", "여행자")
    assert edited["updated_at"].endswith("Z")


def test_delete_review_removes_comments(client):
    review_id = write(client).json()["id"]
    comment_id = write_comment(client, review_id).json()["id"]
    assert client.get(URL).json()["items"][0]["comment_count"] == 1
    assert client.post(f"/api/reviews/{review_id}/delete", json={"password": "wrong"}).status_code == 403
    assert client.post(f"/api/reviews/{review_id}/delete", json={"password": "test-pass"}).status_code == 204
    assert client.get(URL).json()["items"] == []
    assert client.post(f"/api/comments/{comment_id}/delete", json={"password": "test-pass"}).status_code == 404


def test_comments(client):
    review_id = write(client).json()["id"]
    url = f"/api/reviews/{review_id}/comments"
    ids = [write_comment(client, review_id, body=str(i)).json()["id"] for i in range(3)]
    first = client.get(url, params={"limit": 2})
    rest = client.get(url, params={"limit": 2, "after_id": ids[1]}).json()
    assert [c["id"] for c in first.json()["items"] + rest["items"]] == ids
    assert (first.json()["has_more"], rest["has_more"]) == (True, False)
    assert first.json()["items"][0]["nickname"] == "익명"
    assert "password" not in first.text
    assert write_comment(client, review_id, body="가" * 301).status_code == 422
    assert client.post(f"/api/comments/{ids[0]}/delete", json={"password": "wrong"}).status_code == 403
    assert client.post(f"/api/comments/{ids[0]}/delete", json={"password": "test-pass"}).status_code == 204
    assert len(client.get(url).json()["items"]) == 2


def test_missing_targets(client):
    assert write(client, url="/api/tours/999/reviews").status_code == 404
    assert client.get("/api/tours/999/reviews").status_code == 404
    assert client.get("/api/reviews/999/comments").status_code == 404
    assert write_comment(client, 999).status_code == 404
    assert client.get(f"/api/reviews/{10**30}/comments").status_code == 422


def test_write_limit_counts_reviews_and_comments(client):
    review_id = client.post(URL, json=REVIEW).json()["id"]
    comment = {"password": "test-pass", "body": "댓글"}
    for _ in range(4):
        assert client.post(f"/api/reviews/{review_id}/comments", json=comment).status_code == 201
    res = client.post(URL, json=REVIEW)
    assert (res.status_code, res.json()["code"]) == (429, "too_many_requests")


def test_password_limit(client):
    first, second = (f"/api/reviews/{write(client).json()['id']}/delete" for _ in range(2))
    for _ in range(5):
        assert client.post(first, json={"password": "wrong"}).status_code == 403
    # 막힌 동안에는 맞는 비밀번호도 받지 않는다. 다른 글은 그대로 된다.
    assert client.post(first, json={"password": "test-pass"}).status_code == 429
    assert client.post(second, json={"password": "test-pass"}).status_code == 204


def test_database_url():
    address = "postgresql://postgres.abc@pooler.example.com:5432/postgres"
    url = Settings(_env_file=None, database_url=address, database_password="a@b/c#%").sqlalchemy_url
    assert (url.drivername, url.password, url.host) == ("postgresql+psycopg", "a@b/c#%", "pooler.example.com")
    assert Settings(_env_file=None, database_url="").sqlalchemy_url.drivername == "sqlite"
