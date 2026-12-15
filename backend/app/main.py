import logging
from contextlib import asynccontextmanager
from pathlib import Path

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse, RedirectResponse
from fastapi.staticfiles import StaticFiles
from sqlalchemy import select

from .config import get_settings
from .content import seed_if_empty
from .db import Base, SessionLocal, engine
from .models import AdminUser
from .routers import admin, auth, public
from .security import hash_password

log = logging.getLogger("portfolio")
ADMIN_DIST = Path(__file__).parent / "static" / "admin"


def bootstrap() -> None:
    Base.metadata.create_all(engine)
    s = get_settings()
    with SessionLocal() as db:
        if seed_if_empty(db):
            log.info("Seeded content from seed.json")
        if not db.scalar(select(AdminUser).limit(1)):
            if s.admin_password:
                db.add(AdminUser(username=s.admin_username, password_hash=hash_password(s.admin_password)))
                db.commit()
                log.info("Created admin user %r", s.admin_username)
            else:
                log.warning("No admin user yet. Set ADMIN_PASSWORD or run: python -m app.cli create-admin")
    if s.secret_key == "change-me-in-production":
        log.warning("SECRET_KEY is the default value. Set a long random SECRET_KEY in production.")


@asynccontextmanager
async def lifespan(_: FastAPI):
    bootstrap()
    yield


app = FastAPI(title="Mossini Portfolio API", version="1.0.0", lifespan=lifespan)
app.add_middleware(
    CORSMiddleware,
    allow_origins=get_settings().cors_list,
    allow_methods=["GET", "POST"],
    allow_headers=["Content-Type"],
)
app.include_router(public.router)
app.include_router(auth.router)
app.include_router(admin.router)


@app.get("/api/health")
def health():
    return {"ok": True}


@app.get("/", include_in_schema=False)
def root():
    return RedirectResponse("/admin/")


# Relative redirect (not FastAPI's automatic absolute one), so behind the Vercel proxy
# the browser stays on the site's own domain.
@app.get("/admin", include_in_schema=False)
def admin_no_slash():
    return RedirectResponse("/admin/")


# Admin panel (built React app). Unknown /admin/* paths fall back to index.html for client-side routing.
if (ADMIN_DIST / "index.html").exists():
    app.mount("/admin/assets", StaticFiles(directory=ADMIN_DIST / "assets"), name="admin-assets")

    @app.get("/admin/{path:path}", include_in_schema=False)
    def admin_spa(path: str):
        f = (ADMIN_DIST / path).resolve()
        if path and f.is_file() and ADMIN_DIST.resolve() in f.parents:
            return FileResponse(f)
        return FileResponse(ADMIN_DIST / "index.html", headers={"Cache-Control": "no-cache"})
