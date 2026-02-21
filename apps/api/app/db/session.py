from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker, declarative_base, Session
from app.core.config import settings

# Sync Engine with utf8 encoding
# settings.SYNC_DATABASE_URL handles the logic
sync_url = settings.SYNC_DATABASE_URL

engine = create_engine(
    sync_url,
    pool_pre_ping=True,
    connect_args={
        "client_encoding": "utf8",
    }
)
SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)

Base = declarative_base()

# Dependency
def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()
