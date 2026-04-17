"""
db/database.py - SQLite engine + session
"""
from sqlalchemy import create_engine, inspect, text
from sqlalchemy.orm import sessionmaker, DeclarativeBase

DATABASE_URL = "sqlite:///./tradex.db"

engine = create_engine(DATABASE_URL, connect_args={"check_same_thread": False})
SessionLocal = sessionmaker(bind=engine, autocommit=False, autoflush=False)

class Base(DeclarativeBase):
    pass

def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()

def init_db():
    from db.models import User, Strategy, Confluence, Trade, TradeConfluence, TradingDay  # noqa

    Base.metadata.create_all(bind=engine)

    inspector = inspect(engine)
    trade_columns = {column["name"] for column in inspector.get_columns("trades")}

    with engine.begin() as connection:
        if "trading_day_id" not in trade_columns:
            connection.execute(text("ALTER TABLE trades ADD COLUMN trading_day_id INTEGER"))
