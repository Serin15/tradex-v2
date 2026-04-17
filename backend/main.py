"""
main.py - FastAPI entry point
"""
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from db.database import init_db
from routers import auth, profile, strategies, trades, stats, trading_days

app = FastAPI(title="TRADEX API", version="1.0.0")

# Allow React frontend to talk to this backend
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:3000"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Initialize DB on startup
@app.on_event("startup")
def startup():
    init_db()

# Routers
app.include_router(auth.router,         prefix="/api/auth",         tags=["Auth"])
app.include_router(profile.router,      prefix="/api/profile",      tags=["Profile"])
app.include_router(strategies.router,   prefix="/api/strategies",   tags=["Strategies"])
app.include_router(trading_days.router, prefix="/api/trading-days", tags=["Trading Days"])
app.include_router(trades.router,       prefix="/api/trades",       tags=["Trades"])
app.include_router(stats.router,        prefix="/api/stats",        tags=["Stats"])

@app.get("/")
def root():
    return {"status": "TRADEX API running"}
