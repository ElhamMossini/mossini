import io
import json

from fastapi import APIRouter, Depends, File, HTTPException, UploadFile
from fastapi.responses import JSONResponse
from PIL import Image, UnidentifiedImageError
from sqlalchemy import func, select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from ..config import get_settings
from ..content import LANGS, SEED_FILE, build_public_content, get_setting, get_texts, import_document, put_setting
from ..db import get_db
from ..models import Media, Message, Project, StackGroup
from ..schemas import (
    MediaOut,
    MessageOut,
    MessagePatch,
    ProjectIn,
    ProjectOut,
    ReorderIn,
    SiteIn,
    StackGroupIn,
    StackGroupOut,
)
from ..security import current_admin

router = APIRouter(prefix="/api/admin", tags=["admin"], dependencies=[Depends(current_admin)])


# ---------- dashboard ----------
@router.get("/stats")
def stats(db: Session = Depends(get_db)):
    count = lambda stmt: db.scalar(select(func.count()).select_from(stmt.subquery())) or 0  # noqa: E731
    latest = db.scalars(select(Message).order_by(Message.created_at.desc()).limit(5)).all()
    return {
        "projects": count(select(Project.id)),
        "visible_projects": count(select(Project.id).where(Project.visible.is_(True))),
        "stack_groups": count(select(StackGroup.id)),
        "messages": count(select(Message.id)),
        "unread": count(select(Message.id).where(Message.is_read.is_(False))),
        "latest_messages": [MessageOut.model_validate(m).model_dump(mode="json") for m in latest],
    }


# ---------- profile & links ----------
@router.get("/site")
def get_site(db: Session = Depends(get_db)):
    return get_setting(db, "site")


@router.put("/site")
def put_site(data: SiteIn, db: Session = Depends(get_db)):
    value = data.model_dump(mode="json")
    put_setting(db, "site", value)
    db.commit()
    return value


# ---------- texts (TR / EN) ----------
def _seed_texts(lang: str) -> dict:
    doc = json.loads(SEED_FILE.read_text(encoding="utf-8"))["i18n"][lang]
    doc.get("work", {}).pop("items", None)
    doc.get("stack", {}).pop("groups", None)
    return doc


def _check_shape(ref, new, path="") -> None:
    """New texts must keep the structure the site's code expects (same keys and value types)."""
    if isinstance(ref, dict):
        if not isinstance(new, dict):
            raise HTTPException(422, f"'{path or 'kök'}' bir nesne olmalı")
        for k, v in ref.items():
            if k not in new:
                raise HTTPException(422, f"'{path}{k}' alanı eksik")
            _check_shape(v, new[k], f"{path}{k}.")
    elif isinstance(ref, list):
        if not isinstance(new, list):
            raise HTTPException(422, f"'{path.rstrip('.')}' bir liste olmalı")
        if ref:
            for i, item in enumerate(new):
                _check_shape(ref[0], item, f"{path}{i}.")
    elif isinstance(ref, bool) or isinstance(new, bool):
        if type(ref) is not type(new):
            raise HTTPException(422, f"'{path.rstrip('.')}' türü hatalı")
    elif isinstance(ref, (int, float)):
        if not isinstance(new, (int, float)):
            raise HTTPException(422, f"'{path.rstrip('.')}' bir sayı olmalı")
    elif isinstance(ref, str):
        if not isinstance(new, str) or len(new) > 5000:
            raise HTTPException(422, f"'{path.rstrip('.')}' metin olmalı (en fazla 5000 karakter)")


def _lang(lang: str) -> str:
    if lang not in LANGS:
        raise HTTPException(404, "Dil bulunamadı")
    return lang


@router.get("/texts/{lang}")
def read_texts(lang: str, db: Session = Depends(get_db)):
    return get_texts(db, _lang(lang))


@router.put("/texts/{lang}")
def put_texts(lang: str, data: dict, db: Session = Depends(get_db)):
    _check_shape(_seed_texts(_lang(lang)), data)
    data.get("work", {}).pop("items", None)
    data.get("stack", {}).pop("groups", None)
    put_setting(db, f"texts_{lang}", data)
    db.commit()
    return data


# ---------- projects ----------
def _ordered(db: Session, model):
    return db.scalars(select(model).order_by(model.position, model.id)).all()


@router.get("/projects", response_model=list[ProjectOut])
def list_projects(db: Session = Depends(get_db)):
    return _ordered(db, Project)


def _save(db: Session, obj) -> None:
    try:
        db.commit()
    except IntegrityError:
        db.rollback()
        raise HTTPException(409, "Bu kısa ad zaten kullanılıyor")
    db.refresh(obj)


@router.post("/projects", response_model=ProjectOut, status_code=201)
def create_project(data: ProjectIn, db: Session = Depends(get_db)):
    pos = (db.scalar(select(func.max(Project.position))) or 0) + 1
    p = Project(**data.model_dump(), position=pos)
    db.add(p)
    _save(db, p)
    return p


def _get(db: Session, model, obj_id: int):
    obj = db.get(model, obj_id)
    if not obj:
        raise HTTPException(404, "Bulunamadı")
    return obj


@router.put("/projects/{pid}", response_model=ProjectOut)
def update_project(pid: int, data: ProjectIn, db: Session = Depends(get_db)):
    p = _get(db, Project, pid)
    for k, v in data.model_dump().items():
        setattr(p, k, v)
    _save(db, p)
    return p


@router.delete("/projects/{pid}", status_code=204)
def delete_project(pid: int, db: Session = Depends(get_db)):
    db.delete(_get(db, Project, pid))
    db.commit()


def _reorder(db: Session, model, ids: list[int]):
    rows = {r.id: r for r in db.scalars(select(model)).all()}
    if set(ids) != set(rows):
        raise HTTPException(422, "Sıralama listesi tüm kayıtları içermeli")
    for pos, i in enumerate(ids):
        rows[i].position = pos
    db.commit()


@router.post("/projects/reorder", response_model=list[ProjectOut])
def reorder_projects(data: ReorderIn, db: Session = Depends(get_db)):
    _reorder(db, Project, data.ids)
    return _ordered(db, Project)


# ---------- tech stack ----------
@router.get("/stack", response_model=list[StackGroupOut])
def list_stack(db: Session = Depends(get_db)):
    return _ordered(db, StackGroup)


@router.post("/stack", response_model=StackGroupOut, status_code=201)
def create_group(data: StackGroupIn, db: Session = Depends(get_db)):
    pos = (db.scalar(select(func.max(StackGroup.position))) or 0) + 1
    g = StackGroup(**data.model_dump(), position=pos)
    db.add(g)
    _save(db, g)
    return g


@router.put("/stack/{gid}", response_model=StackGroupOut)
def update_group(gid: int, data: StackGroupIn, db: Session = Depends(get_db)):
    g = _get(db, StackGroup, gid)
    for k, v in data.model_dump().items():
        setattr(g, k, v)
    _save(db, g)
    return g


@router.delete("/stack/{gid}", status_code=204)
def delete_group(gid: int, db: Session = Depends(get_db)):
    db.delete(_get(db, StackGroup, gid))
    db.commit()


@router.post("/stack/reorder", response_model=list[StackGroupOut])
def reorder_stack(data: ReorderIn, db: Session = Depends(get_db)):
    _reorder(db, StackGroup, data.ids)
    return _ordered(db, StackGroup)


# ---------- media ----------
ALLOWED = {"PNG": "image/png", "JPEG": "image/jpeg", "WEBP": "image/webp", "GIF": "image/gif"}


def _media_out(m: Media) -> dict:
    out = MediaOut.model_validate(m)
    out.url = f"/api/media/{m.id}"
    return out.model_dump(mode="json")


@router.get("/media")
def list_media(db: Session = Depends(get_db)):
    rows = db.scalars(select(Media).order_by(Media.created_at.desc())).all()
    return [_media_out(m) for m in rows]


@router.post("/media", status_code=201)
async def upload_media(file: UploadFile = File(...), db: Session = Depends(get_db)):
    limit = get_settings().max_upload_mb * 1024 * 1024
    data = await file.read(limit + 1)
    if len(data) > limit:
        raise HTTPException(413, f"Dosya en fazla {get_settings().max_upload_mb} MB olabilir")
    try:
        with Image.open(io.BytesIO(data)) as img:
            fmt = img.format
            img.verify()
        with Image.open(io.BytesIO(data)) as img:
            width, height = img.size
    except (UnidentifiedImageError, OSError, SyntaxError):
        raise HTTPException(415, "Yalnızca PNG, JPEG, WEBP veya GIF görseller yüklenebilir")
    if fmt not in ALLOWED:
        raise HTTPException(415, "Yalnızca PNG, JPEG, WEBP veya GIF görseller yüklenebilir")
    m = Media(
        filename=(file.filename or "image")[:255],
        content_type=ALLOWED[fmt],
        width=width,
        height=height,
        size=len(data),
        data=data,
    )
    db.add(m)
    db.commit()
    return _media_out(m)


@router.delete("/media/{mid}", status_code=204)
def delete_media(mid: int, db: Session = Depends(get_db)):
    m = _get(db, Media, mid)
    for p in db.scalars(select(Project).where(Project.image_id == mid)).all():
        p.image_id = None
    db.delete(m)
    db.commit()


# ---------- messages ----------
@router.get("/messages", response_model=list[MessageOut])
def list_messages(db: Session = Depends(get_db)):
    return db.scalars(select(Message).order_by(Message.created_at.desc())).all()


@router.patch("/messages/{mid}", response_model=MessageOut)
def patch_message(mid: int, data: MessagePatch, db: Session = Depends(get_db)):
    m = _get(db, Message, mid)
    m.is_read = data.is_read
    db.commit()
    return m


@router.delete("/messages/{mid}", status_code=204)
def delete_message(mid: int, db: Session = Depends(get_db)):
    db.delete(_get(db, Message, mid))
    db.commit()


# ---------- backup ----------
@router.get("/export")
def export_content(db: Session = Depends(get_db)):
    doc = build_public_content(db)
    # Include hidden projects too, so a restore is complete.
    hidden = db.scalars(select(Project).where(Project.visible.is_(False))).all()
    doc["hidden_projects"] = [ProjectOut.model_validate(p).model_dump(mode="json") for p in hidden]
    return JSONResponse(doc, headers={"Content-Disposition": 'attachment; filename="portfolio-content.json"'})


@router.post("/import")
def import_content(doc: dict, db: Session = Depends(get_db)):
    for key in ("site", "projects", "stack", "i18n"):
        if key not in doc:
            raise HTTPException(422, f"Yedek dosyasında '{key}' yok")
    for lang in LANGS:
        _check_shape(_seed_texts(lang), {k: v for k, v in doc["i18n"].get(lang, {}).items()})
    import_document(db, doc)
    for raw in doc.get("hidden_projects", []):
        data = ProjectIn.model_validate(raw).model_dump()
        db.add(Project(**data, position=raw.get("position", 999)))
    db.commit()
    return {"ok": True}
