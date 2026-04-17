"""
routers/auth.py — Register + Login endpoints
"""
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from pydantic import BaseModel
from db.database import get_db
from logic.auth import register_user, login_user, create_token

router = APIRouter()

class AuthRequest(BaseModel):
    username: str
    password: str

@router.post("/register")
def register(body: AuthRequest, db: Session = Depends(get_db)):
    success, msg, user = register_user(db, body.username, body.password)
    if not success:
        raise HTTPException(status_code=400, detail=msg)
    return {"message": msg}

@router.post("/login")
def login(body: AuthRequest, db: Session = Depends(get_db)):
    success, msg, user = login_user(db, body.username, body.password)
    if not success:
        raise HTTPException(status_code=401, detail=msg)
    token = create_token(user.id, user.username)
    return {
        "token": token,
        "user": {
            "id": user.id,
            "username": user.username,
            "onboarding_done": user.onboarding_done,
            "markets": user.markets or [],
            "trading_pairs": user.trading_pairs or [],
            "timeframe_style": user.timeframe_style,
            "execution_model": user.execution_model,
            "has_strategy": user.has_strategy,
            "strategy_type": user.strategy_type,
            "risk_per_trade": user.risk_per_trade,
            "max_trades_per_day": user.max_trades_per_day,
            "track_fields": user.track_fields or [],
            "main_problems": user.main_problems or [],
        }
    }
