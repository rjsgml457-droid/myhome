"""Cloudflare Workers의 시작 파일. 내 PC에서는 uvicorn이 app.main을 바로 켠다."""

from workers import asgi

from app.main import app

Default = asgi.entrypoint(app)
