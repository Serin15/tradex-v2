"""
logic/auth.py — Password hashing + JWT token generation
"""
import bcrypt
from datetime import datetime, timedelta
from jose import jwt, JWTError
from sqlalchemy.orm import Session
from db.models import User

SECRET_KEY = "tradex-secret-key-change-in-production"
ALGORITHM = "HS256"
TOKEN_EXPIRE_HOURS = 24 * 7  # 7 days


def hash_password(password: str) -> str:
    return bcrypt.hashpw(password.encode(), bcrypt.gensalt()).decode()


def verify_password(password: str, hashed: str) -> bool:
    return bcrypt.checkpw(password.encode(), hashed.encode())


def create_token(user_id: int, username: str) -> str:
    payload = {
        "sub": str(user_id),
        "username": username,
        "exp": datetime.utcnow() + timedelta(hours=TOKEN_EXPIRE_HOURS)
    }
    return jwt.encode(payload, SECRET_KEY, algorithm=ALGORITHM)


def decode_token(token: str) -> dict | None:
    try:
        return jwt.decode(token, SECRET_KEY, algorithms=[ALGORITHM])
    except JWTError:
        return None


def register_user(db: Session, username: str, password: str) -> tuple[bool, str, User | None]:
    if len(username.strip()) < 3:
        return False, "Username must be at least 3 characters.", None
    if len(password) < 6:
        return False, "Password must be at least 6 characters.", None
    if db.query(User).filter(User.username == username.strip()).first():
        return False, "Username already taken.", None

    user = User(username=username.strip(), password_hash=hash_password(password))
    db.add(user)
    db.commit()
    db.refresh(user)
    return True, "Account created.", user


def login_user(db: Session, username: str, password: str) -> tuple[bool, str, User | None]:
    user = db.query(User).filter(User.username == username.strip()).first()
    if not user:
        return False, "Username not found.", None
    if not verify_password(password, user.password_hash):
        return False, "Incorrect password.", None
    return True, "OK", user


def get_current_user(db: Session, token: str) -> User | None:
    payload = decode_token(token)
    if not payload:
        return None
    return db.query(User).filter(User.id == int(payload["sub"])).first()
