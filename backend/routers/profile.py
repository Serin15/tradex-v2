"""
routers/profile.py — Updated for new onboarding fields
"""
from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session
from pydantic import BaseModel
from typing import Optional, List
from db.database import get_db
from db.models import User
from routers.deps import get_user

router = APIRouter()


class OnboardingData(BaseModel):
    # Step 1
    markets: List[str] = []
    trading_pairs: List[str] = []
    # Step 2
    timeframe_style: Optional[str] = None
    # Step 3
    execution_model: Optional[str] = None
    # Step 4
    has_strategy: bool = False
    strategy_type: Optional[str] = None
    # Step 5
    risk_per_trade: Optional[str] = None
    max_trades_per_day: Optional[str] = None
    # Step 6
    track_fields: List[str] = []
    # Step 7
    main_problems: List[str] = []
    # Mark done
    onboarding_done: bool = True


class ProfileUpdate(BaseModel):
    markets: Optional[List[str]] = None
    trading_pairs: Optional[List[str]] = None
    timeframe_style: Optional[str] = None
    execution_model: Optional[str] = None
    has_strategy: Optional[bool] = None
    strategy_type: Optional[str] = None
    risk_per_trade: Optional[str] = None
    max_trades_per_day: Optional[str] = None
    track_fields: Optional[List[str]] = None
    main_problems: Optional[List[str]] = None


def user_to_dict(user: User) -> dict:
    return {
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


@router.get("/")
def get_profile(user: User = Depends(get_user)):
    return user_to_dict(user)


@router.put("/onboarding")
def complete_onboarding(body: OnboardingData, user: User = Depends(get_user), db: Session = Depends(get_db)):
    """Called once when user finishes onboarding."""
    user.markets = body.markets
    user.trading_pairs = body.trading_pairs
    user.timeframe_style = body.timeframe_style
    user.execution_model = body.execution_model
    user.has_strategy = body.has_strategy
    user.strategy_type = body.strategy_type
    user.risk_per_trade = body.risk_per_trade
    user.max_trades_per_day = body.max_trades_per_day
    user.track_fields = body.track_fields
    user.main_problems = body.main_problems
    user.onboarding_done = True
    db.commit()
    return user_to_dict(user)


@router.put("/")
def update_profile(body: ProfileUpdate, user: User = Depends(get_user), db: Session = Depends(get_db)):
    """Called from Profile page to update individual fields."""
    if body.markets is not None: user.markets = body.markets
    if body.trading_pairs is not None: user.trading_pairs = body.trading_pairs
    if body.timeframe_style is not None: user.timeframe_style = body.timeframe_style
    if body.execution_model is not None: user.execution_model = body.execution_model
    if body.has_strategy is not None: user.has_strategy = body.has_strategy
    if body.strategy_type is not None: user.strategy_type = body.strategy_type
    if body.risk_per_trade is not None: user.risk_per_trade = body.risk_per_trade
    if body.max_trades_per_day is not None: user.max_trades_per_day = body.max_trades_per_day
    if body.track_fields is not None: user.track_fields = body.track_fields
    if body.main_problems is not None: user.main_problems = body.main_problems
    db.commit()
    return user_to_dict(user)
