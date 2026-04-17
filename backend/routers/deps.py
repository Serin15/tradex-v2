"""
routers/deps.py — Shared dependency: get current user from Bearer token
"""
from fastapi import Depends, HTTPException, Header
from sqlalchemy.orm import Session
from db.database import get_db
from logic.auth import get_current_user
from db.models import User


def get_user(authorization: str = Header(...), db: Session = Depends(get_db)) -> User:
    if not authorization.startswith("Bearer "):
        raise HTTPException(status_code=401, detail="Invalid token format.")
    token = authorization.split(" ")[1]
    user = get_current_user(db, token)
    if not user:
        raise HTTPException(status_code=401, detail="Invalid or expired token.")
    return user
