"""배포할 때 빌드된 화면(frontend/dist)을 API와 같은 주소에서 내보낸다."""

from pathlib import Path

from fastapi import FastAPI
from starlette.exceptions import HTTPException
from starlette.responses import Response
from starlette.staticfiles import StaticFiles
from starlette.types import Scope


class Frontend(StaticFiles):
    async def get_response(self, path: str, scope: Scope) -> Response:
        url = scope["path"]
        try:
            response = await super().get_response(path, scope)
        except HTTPException as exc:
            # /place/126508처럼 화면이 처리하는 주소는 index.html을 준다. 없는 API와 파일은 404로 둔다.
            is_page = not url.startswith("/api/") and "." not in url.rsplit("/", 1)[-1]
            if exc.status_code != 404 or not is_page:
                raise
            response = await super().get_response("index.html", scope)
        # assets의 파일은 내용이 바뀌면 이름도 바뀌어 오래 저장해도 된다. 나머지는 매번 새 버전을 확인한다.
        cache = "public, max-age=31536000, immutable" if url.startswith("/assets/") else "no-cache"
        response.headers["Cache-Control"] = cache
        return response


def add_frontend(app: FastAPI, dist: Path) -> None:
    if not (dist / "index.html").is_file():
        raise RuntimeError("frontend/dist가 없어요. frontend 폴더에서 npm run build를 먼저 실행하세요.")
    app.mount("/", Frontend(directory=dist, html=True))
