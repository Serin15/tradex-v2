"""
routers/strategies.py — Extended Strategy Builder
"""
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from pydantic import BaseModel
from typing import Optional, List
from db.database import get_db
from db.models import User, Strategy, Confluence
from routers.deps import get_user

router = APIRouter()

FRAMEWORKS = [
    "ICT (Inner Circle Trader)", "SMC / SMT", "Supply & Demand",
    "Price Action", "Wyckoff", "MMXM", "Custom / Alta"
]

DEFAULT_LEVELS = ["Daily High", "Daily Low", "PDH", "PDL", "Asia High", "Asia Low", "Weekly High", "Weekly Low", "NWOG", "NDOG"]
DEFAULT_CONFLUENCES_ICT = ["FVG", "Order Block", "BOS", "MSS / CHOCH", "Liquidity Sweep", "Breaker Block", "OTE", "Rejection Wick"]
DEFAULT_CONFLUENCES_SD = ["Supply Zone", "Demand Zone", "Rally Base Rally", "Drop Base Drop", "Rally Base Drop", "Imbalance"]
DEFAULT_CONFLUENCES_PA = ["Pin Bar", "Engulfing", "Inside Bar", "Support/Resistance", "Trend Line Break", "Double Top/Bottom"]
DEFAULT_SESSIONS = ["Londra a luat lichiditate", "Direcție NY așteptată", "Asia range definit", "Killzone activ"]
DEFAULT_ENTRY_TYPES = ["Market", "Limit", "Stop", "CE (Candle Entry)", "FVG Entry"]
DEFAULT_BEHAVIOR_TAGS = ["FOMO", "Revenge trading", "Overtrade", "Early exit", "No SL", "Disciplinat", "Plan respectat", "Patient entry"]


class StrategyCreate(BaseModel):
    name: str
    framework: str
    rules: dict = {}
    bias_timeframes: List[str] = []
    key_levels: List[str] = []
    confluences_list: List[str] = []
    session_checks: List[str] = []
    entry_types: List[str] = []
    behavior_tags: List[str] = []


def strategy_to_dict(s: Strategy) -> dict:
    return {
        "id": s.id,
        "name": s.name,
        "framework": s.framework,
        "is_active": s.is_active,
        "rules": s.rules or {},
        "bias_timeframes": s.bias_timeframes or [],
        "key_levels": s.key_levels or [],
        "confluences_list": s.confluences_list or [],
        "session_checks": s.session_checks or [],
        "entry_types": s.entry_types or [],
        "behavior_tags": s.behavior_tags or [],
        "created_at": s.created_at.isoformat(),
        "confluences": [{"id": c.id, "name": c.name} for c in s.confluences]
    }


@router.get("/defaults")
def get_defaults(framework: str = "ICT (Inner Circle Trader)"):
    """Returns default suggestions based on framework."""
    conf_map = {
        "ICT (Inner Circle Trader)": DEFAULT_CONFLUENCES_ICT,
        "SMC / SMT": DEFAULT_CONFLUENCES_ICT,
        "Supply & Demand": DEFAULT_CONFLUENCES_SD,
        "Price Action": DEFAULT_CONFLUENCES_PA,
    }
    return {
        "frameworks": FRAMEWORKS,
        "bias_timeframes": ["Daily", "4H", "1H", "15min", "5min", "1min"],
        "key_levels": DEFAULT_LEVELS,
        "confluences": conf_map.get(framework, DEFAULT_CONFLUENCES_ICT),
        "session_checks": DEFAULT_SESSIONS,
        "entry_types": DEFAULT_ENTRY_TYPES,
        "behavior_tags": DEFAULT_BEHAVIOR_TAGS,
    }


@router.get("/")
def get_strategies(user: User = Depends(get_user), db: Session = Depends(get_db)):
    strategies = db.query(Strategy).filter(Strategy.user_id == user.id).order_by(Strategy.created_at.desc()).all()
    return [strategy_to_dict(s) for s in strategies]


@router.post("/")
def create_strategy(body: StrategyCreate, user: User = Depends(get_user), db: Session = Depends(get_db)):
    if not body.name.strip():
        raise HTTPException(status_code=400, detail="Strategy name is required.")
    s = Strategy(
        user_id=user.id,
        name=body.name.strip(),
        framework=body.framework,
        rules=body.rules,
        bias_timeframes=body.bias_timeframes,
        key_levels=body.key_levels,
        confluences_list=body.confluences_list,
        session_checks=body.session_checks,
        entry_types=body.entry_types,
        behavior_tags=body.behavior_tags,
    )
    db.add(s)
    db.commit()
    db.refresh(s)
    return strategy_to_dict(s)


@router.put("/{strategy_id}")
def update_strategy(strategy_id: int, body: StrategyCreate, user: User = Depends(get_user), db: Session = Depends(get_db)):
    s = db.query(Strategy).filter(Strategy.id == strategy_id, Strategy.user_id == user.id).first()
    if not s:
        raise HTTPException(status_code=404, detail="Strategy not found.")
    s.name = body.name.strip()
    s.framework = body.framework
    s.rules = body.rules
    s.bias_timeframes = body.bias_timeframes
    s.key_levels = body.key_levels
    s.confluences_list = body.confluences_list
    s.session_checks = body.session_checks
    s.entry_types = body.entry_types
    s.behavior_tags = body.behavior_tags
    db.commit()
    return strategy_to_dict(s)


@router.delete("/{strategy_id}")
def delete_strategy(strategy_id: int, user: User = Depends(get_user), db: Session = Depends(get_db)):
    s = db.query(Strategy).filter(Strategy.id == strategy_id, Strategy.user_id == user.id).first()
    if not s:
        raise HTTPException(status_code=404, detail="Strategy not found.")
    db.delete(s)
    db.commit()
    return {"message": "Deleted."}


@router.post("/{strategy_id}/confluences")
def add_confluence(strategy_id: int, body: dict, user: User = Depends(get_user), db: Session = Depends(get_db)):
    s = db.query(Strategy).filter(Strategy.id == strategy_id, Strategy.user_id == user.id).first()
    if not s:
        raise HTTPException(status_code=404, detail="Strategy not found.")
    c = Confluence(strategy_id=strategy_id, name=body.get("name", "").strip())
    db.add(c)
    db.commit()
    db.refresh(c)
    return {"id": c.id, "name": c.name}


@router.delete("/{strategy_id}/confluences/{confluence_id}")
def delete_confluence(strategy_id: int, confluence_id: int, user: User = Depends(get_user), db: Session = Depends(get_db)):
    c = db.query(Confluence).filter(Confluence.id == confluence_id, Confluence.strategy_id == strategy_id).first()
    if not c:
        raise HTTPException(status_code=404, detail="Not found.")
    db.delete(c)
    db.commit()
    return {"message": "Deleted."}
