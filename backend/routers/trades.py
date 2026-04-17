"""
routers/trades.py — Fixed:
  Bug #5: TradeConfluence se sterge si se recreaza la update
  Bug #8: trading_day_id validat corect ca int sau None
"""
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session, joinedload
from pydantic import BaseModel
from typing import List, Optional
from datetime import datetime
from db.database import get_db
from db.models import User, Trade, TradeConfluence, Strategy, TradingDay, Confluence
from routers.deps import get_user

router = APIRouter()


def validate_trading_day(db: Session, user_id: int, trading_day_id: Optional[int]):
    if not trading_day_id:
        return None
    trading_day = db.query(TradingDay).filter(
        TradingDay.id == trading_day_id,
        TradingDay.user_id == user_id,
    ).first()
    if not trading_day:
        raise HTTPException(status_code=404, detail="Ziua de trading selectata nu a fost gasita.")
    return trading_day


class TradeCreate(BaseModel):
    strategy_id: int
    trading_day_id: Optional[int] = None
    pair: str
    session: str
    direction: str
    result_r: float
    confluences_hit: List[str] = []
    entry_type: Optional[str] = ""
    behavior_tags_hit: List[str] = []
    session_checks_hit: List[str] = []
    key_levels_hit: List[str] = []
    bias_confirmation: Optional[str] = ""
    emotion: Optional[str] = ""
    followed_plan: Optional[str] = ""
    risk_percent: Optional[float] = None
    lot_size: Optional[str] = ""
    rr_value: Optional[float] = None
    notes: str = ""
    screenshot: str = ""


def trade_to_dict(t: Trade) -> dict:
    return {
        "id": t.id,
        "trading_day_id": t.trading_day_id,
        "pair": t.pair,
        "session": t.session,
        "direction": t.direction,
        "result_r": t.result_r,
        "entry_type": t.entry_type or "",
        "behavior_tags_hit": t.behavior_tags_hit or [],
        "notes": t.notes,
        "screenshot": t.screenshot,
        "created_at": t.created_at.isoformat(),
        "strategy_snapshot": t.strategy_snapshot,
        "confluences_hit": t.confluences_hit or [],
        "session_checks_hit": (t.session_data or {}).get("checks_hit", []),
        "key_levels_hit": (t.levels_hit or {}).get("levels", []),
        "bias_confirmation": (t.bias_data or {}).get("confirmation", ""),
        "emotion": t.emotion or "",
        "followed_plan": t.followed_plan or "",
        "risk_percent": t.risk_percent,
        "lot_size": (t.bias_data or {}).get("lot_size", ""),
        "rr_value": (t.bias_data or {}).get("rr_value"),
        "confluences": [
            {"id": c.confluence_id, "name": c.confluence_name_snapshot}
            for c in t.confluences
        ],
    }


def build_strategy_snapshot(strategy: Strategy) -> dict:
    return {
        "strategy_id": strategy.id,
        "strategy_name": strategy.name,
        "framework": strategy.framework,
        "rules": strategy.rules,
        "confluences_list": strategy.confluences_list or [],
        "entry_types": strategy.entry_types or [],
        "behavior_tags": strategy.behavior_tags or [],
        "session_checks": strategy.session_checks or [],
        "key_levels": strategy.key_levels or [],
        "bias_timeframes": strategy.bias_timeframes or [],
    }


def apply_trade_body(trade: Trade, body: TradeCreate, strategy: Strategy):
    trade.strategy_id = body.strategy_id
    trade.trading_day_id = body.trading_day_id
    trade.pair = body.pair.upper()
    trade.session = body.session
    trade.direction = body.direction
    trade.result_r = body.result_r
    trade.entry_type = body.entry_type or ""
    trade.behavior_tags_hit = body.behavior_tags_hit
    trade.confluences_hit = body.confluences_hit
    trade.emotion = body.emotion or ""
    trade.followed_plan = body.followed_plan or ""
    trade.risk_percent = body.risk_percent
    trade.notes = body.notes
    trade.screenshot = body.screenshot or None
    trade.strategy_snapshot = build_strategy_snapshot(strategy)
    trade.session_data = {"checks_hit": body.session_checks_hit}
    trade.levels_hit = {"levels": body.key_levels_hit}
    trade.bias_data = {
        "confirmation": body.bias_confirmation,
        "lot_size": body.lot_size or "",
        "rr_value": body.rr_value,
    }


# FIX BUG #5: sincronizeaza tabelul trade_confluences cu confluences_hit
def sync_trade_confluences(db: Session, trade: Trade, confluences_hit: List[str], strategy: Strategy):
    """
    Sterge toate TradeConfluence existente si le recreaza pe baza confluences_hit.
    Asa tabelul e mereu sincronizat cu confluences_hit (JSON).
    """
    # Sterge toate legaturile vechi
    db.query(TradeConfluence).filter(TradeConfluence.trade_id == trade.id).delete()

    # Recreaza doar daca confluenta exista in tabelul Confluence
    for conf_name in confluences_hit:
        if not conf_name:
            continue
        confluence = db.query(Confluence).filter(
            Confluence.strategy_id == strategy.id,
            Confluence.name == conf_name,
        ).first()
        if confluence:
            tc = TradeConfluence(
                trade_id=trade.id,
                confluence_id=confluence.id,
                confluence_name_snapshot=conf_name,
            )
            db.add(tc)


@router.get("/")
def get_trades(user: User = Depends(get_user), db: Session = Depends(get_db)):
    trades = (
        db.query(Trade)
        .options(joinedload(Trade.confluences))
        .filter(Trade.user_id == user.id)
        .order_by(Trade.created_at.desc())
        .all()
    )
    return [trade_to_dict(t) for t in trades]


@router.post("/")
def create_trade(body: TradeCreate, user: User = Depends(get_user), db: Session = Depends(get_db)):
    strategy = db.query(Strategy).filter(
        Strategy.id == body.strategy_id,
        Strategy.user_id == user.id
    ).first()
    if not strategy:
        raise HTTPException(status_code=404, detail="Strategia nu a fost gasita.")

    validate_trading_day(db, user.id, body.trading_day_id)

    trade = Trade(
        user_id=user.id,
        strategy_snapshot=build_strategy_snapshot(strategy),
        created_at=datetime.utcnow(),
    )
    apply_trade_body(trade, body, strategy)
    db.add(trade)
    db.flush()  # genereaza trade.id fara commit

    # FIX BUG #5: sincronizeaza TradeConfluence la creare
    sync_trade_confluences(db, trade, body.confluences_hit, strategy)

    db.commit()
    db.refresh(trade)
    return trade_to_dict(trade)


@router.put("/{trade_id}")
def update_trade(trade_id: int, body: TradeCreate, user: User = Depends(get_user), db: Session = Depends(get_db)):
    trade = db.query(Trade).filter(Trade.id == trade_id, Trade.user_id == user.id).first()
    if not trade:
        raise HTTPException(status_code=404, detail="Trade-ul nu a fost gasit.")

    strategy = db.query(Strategy).filter(
        Strategy.id == body.strategy_id,
        Strategy.user_id == user.id
    ).first()
    if not strategy:
        raise HTTPException(status_code=404, detail="Strategia nu a fost gasita.")

    # FIX BUG #8: trading_day_id validat — vine ca int sau None, niciodata NaN
    validate_trading_day(db, user.id, body.trading_day_id)

    apply_trade_body(trade, body, strategy)

    # FIX BUG #5: sincronizeaza TradeConfluence la update
    sync_trade_confluences(db, trade, body.confluences_hit, strategy)

    db.commit()
    db.refresh(trade)
    return trade_to_dict(trade)


@router.delete("/{trade_id}")
def delete_trade(trade_id: int, user: User = Depends(get_user), db: Session = Depends(get_db)):
    t = db.query(Trade).filter(Trade.id == trade_id, Trade.user_id == user.id).first()
    if not t:
        raise HTTPException(status_code=404, detail="Trade-ul nu a fost gasit.")
    db.delete(t)
    db.commit()
    return {"message": "Deleted."}
