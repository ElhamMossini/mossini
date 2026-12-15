"""Usage:
    python -m app.cli create-admin            # create an admin (or reset its password)
"""

import getpass
import sys

from sqlalchemy import select

from .db import Base, SessionLocal, engine
from .models import AdminUser
from .security import hash_password


def create_admin() -> None:
    Base.metadata.create_all(engine)
    username = input("Kullanıcı adı [admin]: ").strip() or "admin"
    pw = getpass.getpass("Şifre (en az 10 karakter): ")
    if len(pw) < 10 or pw != getpass.getpass("Şifre (tekrar): "):
        sys.exit("Şifre en az 10 karakter olmalı ve iki giriş aynı olmalı.")
    with SessionLocal() as db:
        user = db.scalar(select(AdminUser).where(AdminUser.username == username))
        if user:
            user.password_hash = hash_password(pw)
            user.token_version += 1
        else:
            db.add(AdminUser(username=username, password_hash=hash_password(pw)))
        db.commit()
    print(f"Tamam: '{username}' hazır.")


if __name__ == "__main__":
    if sys.argv[1:] == ["create-admin"]:
        create_admin()
    else:
        print(__doc__)
