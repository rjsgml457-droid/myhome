from pathlib import Path

from pydantic_settings import BaseSettings, SettingsConfigDict
from sqlalchemy.engine import URL, make_url

BACKEND_DIR = Path(__file__).resolve().parent.parent


class Settings(BaseSettings):
    # 인증키는 화면 개발 서버와 같은 파일(.env.local)에서 읽는다.
    model_config = SettingsConfigDict(env_file=(BACKEND_DIR.parent / ".env.local", BACKEND_DIR / ".env"), extra="ignore")

    database_url: str = ""
    database_password: str = ""
    tour_api_key: str = ""

    @property
    def sqlalchemy_url(self) -> URL:
        url = self.database_url.strip()
        if not url:
            return make_url(f"sqlite:///{(BACKEND_DIR / 'dev.db').as_posix()}")
        # Supabase가 주는 주소를 psycopg 3 드라이버용으로 바꾼다.
        parsed = make_url(url)
        if parsed.drivername in ("postgresql", "postgres"):
            parsed = parsed.set(drivername="postgresql+psycopg")
        # 비밀번호를 따로 받으면 특수문자를 주소 규칙에 맞게 바꿀 필요가 없다.
        if self.database_password:
            parsed = parsed.set(password=self.database_password)
        return parsed


settings = Settings()
