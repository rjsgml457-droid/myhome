from pathlib import Path

from pydantic_settings import BaseSettings, SettingsConfigDict

BACKEND_DIR = Path(__file__).resolve().parent.parent


class Settings(BaseSettings):
    # 인증키는 화면 개발 서버와 같은 파일(.env.local)에서 읽는다.
    model_config = SettingsConfigDict(env_file=(BACKEND_DIR.parent / ".env.local", BACKEND_DIR / ".env"), extra="ignore")

    database_url: str = ""
    tour_api_key: str = ""

    @property
    def sqlalchemy_url(self) -> str:
        url = self.database_url.strip()
        if not url:
            return f"sqlite:///{(BACKEND_DIR / 'dev.db').as_posix()}"
        # Supabase가 주는 주소를 psycopg 3 드라이버용으로 바꾼다.
        return url.replace("postgresql://", "postgresql+psycopg://", 1)


settings = Settings()
