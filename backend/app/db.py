from collections.abc import Iterator

from sqlalchemy import create_engine
from sqlalchemy.orm import DeclarativeBase, Session, sessionmaker

from app.config import get_settings

# pool_pre_ping biar koneksi yang udah putus dicek dulu sebelum dipakai
engine = create_engine(get_settings().database_url, pool_pre_ping=True)
SessionLocal = sessionmaker(bind=engine, autoflush=False, expire_on_commit=False)


class Base(DeclarativeBase):
    pass


def get_db() -> Iterator[Session]:
    # satu session per request, ditutup lagi di finally walaupun ada error
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()
