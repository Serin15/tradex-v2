"""
routers/trading_days.py - Trading day planning and review workflow
"""
from datetime import datetime
from typing import List, Optional

from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel
from sqlalchemy.orm import Session, joinedload

from db.database import get_db
from db.models import Strategy, Trade, TradingDay, User
from routers.deps import get_user
from routers.trades import trade_to_dict

router = APIRouter()


class TradingDayPayload(BaseModel):
    date: str
    strategy_id: Optional[int] = None
    day_type: str = "LIVE"
    market: str = ""
    instrument: str = ""
    session_focus: str = ""
    htf_bias: str = ""
    key_levels: List[str] = []
    london_taken: str = ""
    ny_expected_direction: str = ""
    main_scenario: str = ""
    invalid_scenario: str = ""
    allowed_setups: List[str] = []
    rules_for_day: str = ""
    daily_notes_pre: str = ""
    daily_notes_post: str = ""
    lesson_learned: str = ""
    discipline_score: int = 0
    execution_score: int = 0
    psychology_score: int = 0


def normalize_date(value: str) -> str:
    try:
        return datetime.fromisoformat(value).date().isoformat()
    except ValueError as exc:
        raise HTTPException(status_code=400, detail="Data zilei nu este valida.") from exc


def clamp_score(value: int) -> int:
    return max(0, min(10, int(value or 0)))


def get_strategy_for_user(db: Session, user_id: int, strategy_id: Optional[int]) -> Optional[Strategy]:
    if not strategy_id:
        return None

    strategy = db.query(Strategy).filter(
        Strategy.id == strategy_id,
        Strategy.user_id == user_id,
    ).first()
    if not strategy:
        raise HTTPException(status_code=404, detail="Strategia selectata nu a fost gasita.")
    return strategy


def apply_payload(day: TradingDay, body: TradingDayPayload, strategy: Optional[Strategy]):
    day.date = normalize_date(body.date)
    day.strategy_id = strategy.id if strategy else None
    day.day_type = (body.day_type or "LIVE").upper()
    day.market = (body.market or "").strip()
    day.instrument = (body.instrument or "").strip().upper()
    day.session_focus = (body.session_focus or "").strip()
    day.htf_bias = (body.htf_bias or "").strip()
    day.key_levels = body.key_levels or []
    day.london_taken = (body.london_taken or "").strip()
    day.ny_expected_direction = (body.ny_expected_direction or "").strip()
    day.main_scenario = (body.main_scenario or "").strip()
    day.invalid_scenario = (body.invalid_scenario or "").strip()
    day.allowed_setups = body.allowed_setups or []
    day.rules_for_day = (body.rules_for_day or "").strip()
    day.daily_notes_pre = (body.daily_notes_pre or "").strip()
    day.daily_notes_post = (body.daily_notes_post or "").strip()
    day.lesson_learned = (body.lesson_learned or "").strip()
    day.discipline_score = clamp_score(body.discipline_score)
    day.execution_score = clamp_score(body.execution_score)
    day.psychology_score = clamp_score(body.psychology_score)


def trading_day_to_dict(day: TradingDay, include_trades: bool = False) -> dict:
    trades = day.trades or []
    total_r = round(sum((trade.result_r or 0) for trade in trades), 2)

    payload = {
        "id": day.id,
        "date": day.date,
        "day_type": day.day_type,
        "market": day.market or "",
        "instrument": day.instrument or "",
        "session_focus": day.session_focus or "",
        "htf_bias": day.htf_bias or "",
        "key_levels": day.key_levels or [],
        "london_taken": day.london_taken or "",
        "ny_expected_direction": day.ny_expected_direction or "",
        "main_scenario": day.main_scenario or "",
        "invalid_scenario": day.invalid_scenario or "",
        "allowed_setups": day.allowed_setups or [],
        "rules_for_day": day.rules_for_day or "",
        "daily_notes_pre": day.daily_notes_pre or "",
        "daily_notes_post": day.daily_notes_post or "",
        "lesson_learned": day.lesson_learned or "",
        "discipline_score": day.discipline_score or 0,
        "execution_score": day.execution_score or 0,
        "psychology_score": day.psychology_score or 0,
        "strategy_id": day.strategy_id,
        "strategy_name": day.strategy.name if day.strategy else "",
        "strategy_framework": day.strategy.framework if day.strategy else "",
        "trade_count": len(trades),
        "total_r": total_r,
        "created_at": day.created_at.isoformat() if day.created_at else None,
        "updated_at": day.updated_at.isoformat() if day.updated_at else None,
    }

    if include_trades:
        payload["trades"] = [trade_to_dict(trade) for trade in trades]

    return payload


@router.get("/")
def get_trading_days(user: User = Depends(get_user), db: Session = Depends(get_db)):
    days = (
        db.query(TradingDay)
        .options(joinedload(TradingDay.strategy), joinedload(TradingDay.trades))
        .filter(TradingDay.user_id == user.id)
        .order_by(TradingDay.date.desc(), TradingDay.created_at.desc())
        .all()
    )
    return [trading_day_to_dict(day) for day in days]


@router.get("/{day_id}")
def get_trading_day(day_id: int, user: User = Depends(get_user), db: Session = Depends(get_db)):
    day = (
        db.query(TradingDay)
        .options(joinedload(TradingDay.strategy), joinedload(TradingDay.trades))
        .filter(TradingDay.id == day_id, TradingDay.user_id == user.id)
        .first()
    )
    if not day:
        raise HTTPException(status_code=404, detail="Ziua de trading nu a fost gasita.")
    return trading_day_to_dict(day, include_trades=True)


@router.post("/")
def create_trading_day(body: TradingDayPayload, user: User = Depends(get_user), db: Session = Depends(get_db)):
    strategy = get_strategy_for_user(db, user.id, body.strategy_id)
    day = TradingDay(user_id=user.id)
    apply_payload(day, body, strategy)
    db.add(day)
    db.commit()
    db.refresh(day)
    day = (
        db.query(TradingDay)
        .options(joinedload(TradingDay.strategy), joinedload(TradingDay.trades))
        .filter(TradingDay.id == day.id)
        .first()
    )
    return trading_day_to_dict(day, include_trades=True)


@router.put("/{day_id}")
def update_trading_day(day_id: int, body: TradingDayPayload, user: User = Depends(get_user), db: Session = Depends(get_db)):
    day = db.query(TradingDay).filter(TradingDay.id == day_id, TradingDay.user_id == user.id).first()
    if not day:
        raise HTTPException(status_code=404, detail="Ziua de trading nu a fost gasita.")

    strategy = get_strategy_for_user(db, user.id, body.strategy_id)
    apply_payload(day, body, strategy)
    db.commit()
    db.refresh(day)
    day = (
        db.query(TradingDay)
        .options(joinedload(TradingDay.strategy), joinedload(TradingDay.trades))
        .filter(TradingDay.id == day.id)
        .first()
    )
    return trading_day_to_dict(day, include_trades=True)


@router.delete("/{day_id}")
def delete_trading_day(day_id: int, user: User = Depends(get_user), db: Session = Depends(get_db)):
    day = db.query(TradingDay).filter(TradingDay.id == day_id, TradingDay.user_id == user.id).first()
    if not day:
        raise HTTPException(status_code=404, detail="Ziua de trading nu a fost gasita.")

    trades = db.query(Trade).filter(Trade.trading_day_id == day.id, Trade.user_id == user.id).all()
    for trade in trades:
        trade.trading_day_id = None

    db.delete(day)
    db.commit()
    return {"message": "Trading day deleted."}
