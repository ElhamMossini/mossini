from fastapi import APIRouter, Depends, HTTPException, Request, Response, status
from sqlalchemy import select
from sqlalchemy.orm import Session

from ..config import get_settings
from ..db import get_db
from ..models import AdminUser
from ..schemas import LoginIn, PasswordChangeIn
from ..security import COOKIE_NAME, RateLimiter, client_ip, create_token, current_admin, hash_password, verify_password

router = APIRouter(prefix="/api/auth", tags=["auth"])
login_limiter = RateLimiter(limit=10, window_s=900)
# Compared against when the username is unknown, so timing does not reveal valid usernames.
_DUMMY_HASH = hash_password("not-a-real-password")


def _set_cookie(response: Response, token: str) -> None:
    s = get_settings()
    response.set_cookie(
        COOKIE_NAME,
        token,
        httponly=True,
        secure=s.cookie_secure,
        samesite="strict",
        max_age=s.session_hours * 3600,
        path="/api",
    )


@router.post("/login")
def login(data: LoginIn, request: Request, response: Response, db: Session = Depends(get_db)):
    login_limiter.check(client_ip(request))
    user = db.scalar(select(AdminUser).where(AdminUser.username == data.username))
    ok = verify_password(data.password, user.password_hash if user else _DUMMY_HASH)
    if not user or not ok:
        raise HTTPException(status.HTTP_401_UNAUTHORIZED, "Kullanıcı adı veya şifre hatalı")
    _set_cookie(response, create_token(user))
    return {"username": user.username}


@router.post("/logout")
def logout(response: Response):
    response.delete_cookie(COOKIE_NAME, path="/api")
    return {"ok": True}


@router.get("/me")
def me(user: AdminUser = Depends(current_admin)):
    return {"username": user.username}


@router.post("/password")
def change_password(
    data: PasswordChangeIn, response: Response, user: AdminUser = Depends(current_admin), db: Session = Depends(get_db)
):
    if not verify_password(data.current_password, user.password_hash):
        raise HTTPException(status.HTTP_400_BAD_REQUEST, "Mevcut şifre hatalı")
    user.password_hash = hash_password(data.new_password)
    user.token_version += 1  # signs out every other session
    db.commit()
    _set_cookie(response, create_token(user))
    return {"ok": True}
