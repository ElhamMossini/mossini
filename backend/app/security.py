import time
from collections import defaultdict, deque
from datetime import datetime, timedelta, timezone

import bcrypt
import jwt
from fastapi import Depends, HTTPException, Request, status
from sqlalchemy.orm import Session

from .config import get_settings
from .db import get_db
from .models import AdminUser

COOKIE_NAME = "admin_session"
CSRF_HEADER = "x-requested-with"


def hash_password(password: str) -> str:
    return bcrypt.hashpw(password.encode(), bcrypt.gensalt()).decode()


def verify_password(password: str, hashed: str) -> bool:
    try:
        return bcrypt.checkpw(password.encode(), hashed.encode())
    except ValueError:
        return False


def create_token(user: AdminUser) -> str:
    s = get_settings()
    exp = datetime.now(timezone.utc) + timedelta(hours=s.session_hours)
    return jwt.encode({"sub": str(user.id), "v": user.token_version, "exp": exp}, s.secret_key, algorithm="HS256")


def current_admin(request: Request, db: Session = Depends(get_db)) -> AdminUser:
    unauthorized = HTTPException(status.HTTP_401_UNAUTHORIZED, "Oturum gerekli")
    token = request.cookies.get(COOKIE_NAME)
    if not token:
        raise unauthorized
    try:
        payload = jwt.decode(token, get_settings().secret_key, algorithms=["HS256"])
    except jwt.PyJWTError:
        raise unauthorized
    user = db.get(AdminUser, int(payload.get("sub", 0)))
    if not user or user.token_version != payload.get("v"):
        raise unauthorized
    # CSRF defence in depth (cookie is also SameSite=Strict): writes must carry a custom header,
    # which browsers never add to cross-site form posts.
    if request.method not in ("GET", "HEAD", "OPTIONS") and request.headers.get(CSRF_HEADER) != "admin":
        raise HTTPException(status.HTTP_403_FORBIDDEN, "Eksik istek başlığı")
    return user


class RateLimiter:
    """Small in-memory sliding-window limiter (per process). Good enough for a single-instance portfolio."""

    def __init__(self, limit: int, window_s: int):
        self.limit, self.window = limit, window_s
        self.hits: dict[str, deque[float]] = defaultdict(deque)

    def check(self, key: str) -> None:
        t = time.monotonic()
        q = self.hits[key]
        while q and t - q[0] > self.window:
            q.popleft()
        if len(q) >= self.limit:
            raise HTTPException(status.HTTP_429_TOO_MANY_REQUESTS, "Çok fazla istek. Biraz sonra tekrar dene.")
        q.append(t)

    def reset(self) -> None:
        self.hits.clear()


def client_ip(request: Request) -> str:
    fwd = request.headers.get("x-forwarded-for")
    if fwd:
        return fwd.split(",")[0].strip()
    return request.client.host if request.client else "unknown"
