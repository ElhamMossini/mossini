"""Builds the public content document in exactly the shape the React site expects,
and seeds the database from seed.json on first start."""

import copy
import json
from pathlib import Path

from sqlalchemy import select
from sqlalchemy.orm import Session

from .models import Project, Setting, StackGroup

LANGS = ("tr", "en")
SEED_FILE = Path(__file__).with_name("seed.json")


def get_setting(db: Session, key: str, default: dict | None = None) -> dict:
    row = db.get(Setting, key)
    return copy.deepcopy(row.value) if row else (default or {})


def put_setting(db: Session, key: str, value: dict) -> None:
    row = db.get(Setting, key)
    if row:
        row.value = value
    else:
        db.add(Setting(key=key, value=value))


def media_url(image_id: int | None) -> str | None:
    return f"/api/media/{image_id}" if image_id else None


def _fill_missing(defaults, stored):
    """Add keys that exist in the defaults but not in stored texts (e.g. sections added in a newer site version)."""
    if isinstance(defaults, dict) and isinstance(stored, dict):
        out = dict(stored)
        for k, v in defaults.items():
            out[k] = _fill_missing(v, stored[k]) if k in stored else copy.deepcopy(v)
        return out
    return stored


# Keys an older site version used and the current one no longer shows; hidden so the panel doesn't list dead fields.
OBSOLETE_KEYS = {"hero": ("subtitle",)}


def get_texts(db: Session, lang: str) -> dict:
    """Stored texts for a language, completed with any keys the built-in seed has and the database lacks."""
    seed = json.loads(SEED_FILE.read_text(encoding="utf-8"))["i18n"].get(lang, {})
    seed.get("work", {}).pop("items", None)
    seed.get("stack", {}).pop("groups", None)
    texts = _fill_missing(seed, get_setting(db, f"texts_{lang}"))
    for section, keys in OBSOLETE_KEYS.items():
        if isinstance(texts.get(section), dict):
            texts[section] = {k: v for k, v in texts[section].items() if k not in keys}
    return texts


def build_public_content(db: Session) -> dict:
    site = get_setting(db, "site")
    projects = db.scalars(select(Project).where(Project.visible.is_(True)).order_by(Project.position, Project.id)).all()
    groups = db.scalars(select(StackGroup).order_by(StackGroup.position, StackGroup.id)).all()

    i18n = {}
    for lang in LANGS:
        texts = get_texts(db, lang)
        texts.setdefault("work", {})["items"] = {
            p.slug: {
                "name": getattr(p, f"name_{lang}") or p.name_tr,
                "kind": getattr(p, f"kind_{lang}") or p.kind_tr,
                "description": getattr(p, f"description_{lang}") or p.description_tr,
            }
            for p in projects
        }
        texts.setdefault("stack", {})["groups"] = {g.slug: getattr(g, f"label_{lang}") or g.label_tr for g in groups}
        i18n[lang] = texts

    return {
        "site": site,
        "projects": [
            {
                "id": p.slug,
                "stack": p.stack or [],
                "github": p.github or None,
                "demo": p.demo or None,
                "image": media_url(p.image_id),
                "tint": p.tint,
                "soft": p.soft,
            }
            for p in projects
        ],
        "stack": [{"id": g.slug, "items": g.items or []} for g in groups],
        "i18n": i18n,
    }


def _clean_link(v: str | None) -> str | None:
    return None if not v or v == "#" else v


def import_document(db: Session, doc: dict) -> None:
    """Replace all content with a document shaped like build_public_content() output (also used for seeding and backups)."""
    put_setting(db, "site", doc.get("site", {}))
    i18n = doc.get("i18n", {})
    for lang in LANGS:
        texts = copy.deepcopy(i18n.get(lang, {}))
        texts.get("work", {}).pop("items", None)
        texts.get("stack", {}).pop("groups", None)
        put_setting(db, f"texts_{lang}", texts)

    for p in db.scalars(select(Project)).all():
        db.delete(p)
    for g in db.scalars(select(StackGroup)).all():
        db.delete(g)
    db.flush()

    for pos, p in enumerate(doc.get("projects", [])):
        items = {lang: i18n.get(lang, {}).get("work", {}).get("items", {}).get(p["id"], {}) for lang in LANGS}
        image = p.get("image") or ""
        image_id = int(image.rsplit("/", 1)[-1]) if image.startswith("/api/media/") else None
        db.add(
            Project(
                slug=p["id"],
                position=pos,
                visible=True,
                stack=p.get("stack", []),
                github=_clean_link(p.get("github")),
                demo=_clean_link(p.get("demo")),
                image_id=image_id,
                tint=p.get("tint") or "#3a5bff",
                soft=p.get("soft") or "linear-gradient(140deg,#dfe5ff 0%,#b9c6ff 100%)",
                **{f"{f}_{lang}": items[lang].get(f, "") for f in ("name", "kind", "description") for lang in LANGS},
            )
        )
    for pos, g in enumerate(doc.get("stack", [])):
        labels = {lang: i18n.get(lang, {}).get("stack", {}).get("groups", {}).get(g["id"], "") for lang in LANGS}
        db.add(StackGroup(slug=g["id"], position=pos, items=g.get("items", []), label_tr=labels["tr"], label_en=labels["en"]))


def seed_if_empty(db: Session) -> bool:
    if db.get(Setting, "site"):
        return False
    import_document(db, json.loads(SEED_FILE.read_text(encoding="utf-8")))
    db.commit()
    return True
