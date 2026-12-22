"""Cloudflare에 로그인하고, Supabase로 가는 연결 통로(Hyperdrive)를 만든다. 처음 한 번만 실행한다.

실행: backend 폴더에서 .venv\\Scripts\\python -m scripts.connect_cloudflare
backend/.env의 DB 주소와 비밀번호를 내 Cloudflare 계정에 저장한다. 값은 화면에 출력하지 않는다.
"""

import re
import shutil
import subprocess
import sys

import httpx

from app.config import BACKEND_DIR, settings

API = "https://api.cloudflare.com/client/v4"
NAME = "korea-tour"
CONFIG = BACKEND_DIR / "wrangler.jsonc"


def wrangler(*args: str, **options) -> subprocess.CompletedProcess:
    npx = shutil.which("npx") or sys.exit("Node.js를 먼저 설치하세요.")
    return subprocess.run([npx, "--yes", "wrangler@4", *args], text=True, encoding="utf-8", **options)


def read_token() -> str | None:
    result = wrangler("auth", "token", capture_output=True, stdin=subprocess.DEVNULL)
    lines = result.stdout.split()
    return lines[-1] if result.returncode == 0 and lines else None


def call(client: httpx.Client, method: str, path: str, **options):
    res = client.request(method, API + path, **options)
    try:
        data = res.json()
    except ValueError:
        sys.exit(f"Cloudflare 응답을 읽지 못했어요. (HTTP {res.status_code})")
    if not data.get("success"):
        # 요청 내용에는 비밀번호가 있어 오류 번호와 문장만 보여 준다.
        reasons = ", ".join(f"{e.get('code')} {e.get('message')}" for e in data.get("errors", []))
        sys.exit(f"Cloudflare가 거절했어요. (HTTP {res.status_code}) {reasons}")
    return data["result"]


def main() -> None:
    db = settings.sqlalchemy_url
    if db.get_backend_name() != "postgresql" or not db.password:
        sys.exit("backend/.env에 DATABASE_URL과 DATABASE_PASSWORD를 먼저 넣으세요.")

    token = read_token()
    if token is None:
        print("브라우저가 열리면 Cloudflare 화면에서 허용(Allow)을 눌러 주세요.")
        wrangler("login")
        token = read_token() or sys.exit("로그인하지 못했어요. 다시 실행해 주세요.")

    with httpx.Client(headers={"Authorization": f"Bearer {token}"}, timeout=60) as client:
        accounts = call(client, "GET", "/accounts")
        if len(accounts) != 1:
            sys.exit(f"Cloudflare 계정이 {len(accounts)}개라 고를 수 없어요.")
        path = f"/accounts/{accounts[0]['id']}/hyperdrive/configs"
        body = {
            "name": NAME,
            "origin": {
                "scheme": "postgres",
                "host": db.host,
                "port": db.port or 5432,
                "database": db.database,
                "user": db.username,
                "password": db.password,
            },
            # 켜 두면 방금 쓴 후기가 최대 1분 동안 목록에 안 보인다.
            "caching": {"disabled": True},
            "mtls": {"sslmode": "require"},
            # Supabase 무료 요금제의 연결 수를 다 쓰지 않게 가장 작은 값으로 둔다.
            "origin_connection_limit": 5,
        }
        found = next((c for c in call(client, "GET", path) if c["name"] == NAME), None)
        if found:
            call(client, "PUT", f"{path}/{found['id']}", json=body)
        else:
            found = call(client, "POST", path, json=body)

    text = CONFIG.read_text(encoding="utf-8")
    text = re.sub(r'("binding": "HYPERDRIVE", "id": ")[0-9a-f]*', rf"\g<1>{found['id']}", text)
    CONFIG.write_text(text, encoding="utf-8", newline="\n")
    print("완료! Cloudflare와 Supabase를 잇는 통로를 만들었어요.")


if __name__ == "__main__":
    main()
