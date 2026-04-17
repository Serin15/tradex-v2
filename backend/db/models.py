"""
db/models.py — Fixed: relatie Strategy -> TradingDay adaugata (bug #2, #7)
"""
from datetime import datetime
from sqlalchemy import Column, Integer, String, Float, Boolean, DateTime, ForeignKey, Text, JSON
from sqlalchemy.orm import relationship
from db.database import Base


class User(Base):
    __tablename__ = "users"
    id                  = Column(Integer, primary_key=True, index=True)
    username            = Column(String(50), unique=True, nullable=False)
    password_hash       = Column(String(255), nullable=False)
    onboarding_done     = Column(Boolean, default=False)
    created_at          = Column(DateTime, default=datetime.utcnow)
    markets             = Column(JSON, default=list)
    trading_pairs       = Column(JSON, default=list)
    timeframe_style     = Column(String(50))
    execution_model     = Column(String(50))
    has_strategy        = Column(Boolean, default=False)
    strategy_type       = Column(String(50))
    risk_per_trade      = Column(String(20))
    max_trades_per_day  = Column(String(20))
    track_fields        = Column(JSON, default=list)
    main_problems       = Column(JSON, default=list)

    strategies   = relationship("Strategy", back_populates="user", cascade="all, delete-orphan")
    trading_days = relationship("TradingDay", back_populates="user", cascade="all, delete-orphan")
    trades       = relationship("Trade", back_populates="user", cascade="all, delete-orphan")


class Strategy(Base):
    __tablename__ = "strategies"
    id              = Column(Integer, primary_key=True, index=True)
    user_id         = Column(Integer, ForeignKey("users.id"), nullable=False)
    name            = Column(String(100), nullable=False)
    framework       = Column(String(100))
    is_active       = Column(Boolean, default=True)
    created_at      = Column(DateTime, default=datetime.utcnow)
    updated_at      = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)
    rules           = Column(JSON, default=dict)
    bias_timeframes = Column(JSON, default=list)
    key_levels      = Column(JSON, default=list)
    confluences_list= Column(JSON, default=list)
    session_checks  = Column(JSON, default=list)
    entry_types     = Column(JSON, default=list)
    behavior_tags   = Column(JSON, default=list)

    user         = relationship("User", back_populates="strategies")
    confluences  = relationship("Confluence", back_populates="strategy", cascade="all, delete-orphan")
    trades       = relationship("Trade", back_populates="strategy")
    # FIX BUG #2 + #7: relatie Strategy -> TradingDay adaugata cu back_populates corect
    # passive_deletes=True: cand stergi o strategie, trading_days.strategy_id devine NULL
    # fara sa sterga zilele (comportament intentionat)
    trading_days = relationship(
        "TradingDay",
        back_populates="strategy",
        passive_deletes=True,
    )


class Confluence(Base):
    __tablename__ = "confluences"
    id          = Column(Integer, primary_key=True, index=True)
    strategy_id = Column(Integer, ForeignKey("strategies.id"), nullable=False)
    name        = Column(String(100), nullable=False)
    description = Column(Text, nullable=True)
    created_at  = Column(DateTime, default=datetime.utcnow)

    strategy    = relationship("Strategy", back_populates="confluences")
    trade_links = relationship("TradeConfluence", back_populates="confluence")


class TradingDay(Base):
    __tablename__ = "trading_days"
    id                    = Column(Integer, primary_key=True, index=True)
    user_id               = Column(Integer, ForeignKey("users.id"), nullable=False)
    # FIX BUG #2: ondelete="SET NULL" — daca stergi strategia, ziua ramane, strategy_id devine NULL
    strategy_id           = Column(Integer, ForeignKey("strategies.id", ondelete="SET NULL"), nullable=True)
    date                  = Column(String(20), nullable=False)
    day_type              = Column(String(20), default="LIVE")
    market                = Column(String(50), default="")
    instrument            = Column(String(50), default="")
    session_focus         = Column(String(50), default="")
    htf_bias              = Column(String(20), default="")
    key_levels            = Column(JSON, default=list)
    london_taken          = Column(String(50), default="")
    ny_expected_direction = Column(String(20), default="")
    main_scenario         = Column(Text, default="")
    invalid_scenario      = Column(Text, default="")
    allowed_setups        = Column(JSON, default=list)
    rules_for_day         = Column(Text, default="")
    daily_notes_pre       = Column(Text, default="")
    daily_notes_post      = Column(Text, default="")
    lesson_learned        = Column(Text, default="")
    discipline_score      = Column(Integer, default=0)
    execution_score       = Column(Integer, default=0)
    psychology_score      = Column(Integer, default=0)
    created_at            = Column(DateTime, default=datetime.utcnow)
    updated_at            = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

    user     = relationship("User", back_populates="trading_days")
    # FIX BUG #7: back_populates="trading_days" leaga corect cu Strategy.trading_days
    strategy = relationship("Strategy", back_populates="trading_days")
    trades   = relationship("Trade", back_populates="trading_day")


class Trade(Base):
    __tablename__ = "trades"
    id                  = Column(Integer, primary_key=True, index=True)
    user_id             = Column(Integer, ForeignKey("users.id"), nullable=False)
    strategy_id         = Column(Integer, ForeignKey("strategies.id"), nullable=True)
    trading_day_id      = Column(Integer, ForeignKey("trading_days.id", ondelete="SET NULL"), nullable=True)
    pair                = Column(String(20), nullable=False)
    session             = Column(String(20))
    direction           = Column(String(10))
    result_r            = Column(Float, nullable=False)
    notes               = Column(Text, nullable=True)
    screenshot          = Column(String(500), nullable=True)
    emotion             = Column(String(50))
    followed_plan       = Column(String(20))
    risk_percent        = Column(Float, nullable=True)
    strategy_snapshot   = Column(JSON, nullable=True)
    created_at          = Column(DateTime, default=datetime.utcnow)
    bias_data           = Column(JSON, default=dict)
    levels_hit          = Column(JSON, default=dict)
    confluences_hit     = Column(JSON, default=list)
    session_data        = Column(JSON, default=dict)
    entry_type          = Column(String(50))
    behavior_tags_hit   = Column(JSON, default=list)

    user        = relationship("User", back_populates="trades")
    strategy    = relationship("Strategy", back_populates="trades")
    trading_day = relationship("TradingDay", back_populates="trades")
    confluences = relationship("TradeConfluence", back_populates="trade", cascade="all, delete-orphan")


class TradeConfluence(Base):
    __tablename__ = "trade_confluences"
    id                       = Column(Integer, primary_key=True, index=True)
    trade_id                 = Column(Integer, ForeignKey("trades.id"), nullable=False)
    confluence_id            = Column(Integer, ForeignKey("confluences.id"), nullable=False)
    confluence_name_snapshot = Column(String(100), nullable=False)

    trade      = relationship("Trade", back_populates="confluences")
    confluence = relationship("Confluence", back_populates="trade_links")
