import io

from PIL import Image


def test_public_content_matches_site_shape(client):
    r = client.get("/api/content")
    assert r.status_code == 200
    c = r.json()
    assert c["site"]["name"] == "Mohammad Elham Mossini"
    assert [p["id"] for p in c["projects"]] == ["examguard", "taskagent"]
    assert c["projects"][0]["demo"] is None  # '#' placeholders become null
    for lang in ("tr", "en"):
        t = c["i18n"][lang]
        assert set(t["work"]["items"]) == {"examguard", "taskagent"}
        assert set(t["stack"]["groups"]) == {"languages", "frontend", "backend", "ai", "tools"}
        assert t["hero"]["titleLines"]
    assert c["i18n"]["tr"]["work"]["items"]["examguard"]["name"] == "ExamGuard AI"


def test_admin_requires_login(client):
    assert client.get("/api/admin/stats").status_code == 401
    assert client.post("/api/auth/login", json={"username": "admin", "password": "wrong"}).status_code == 401


def test_writes_require_csrf_header(admin):
    del admin.headers["X-Requested-With"]
    r = admin.put("/api/admin/site", json={"name": "X", "shortName": "X", "email": "a@b.co"})
    assert r.status_code == 403


def test_edit_site_and_texts(admin):
    r = admin.put(
        "/api/admin/site",
        json={"name": "Elham", "shortName": "E", "email": "me@example.com", "github": "https://github.com/me", "linkedin": ""},
    )
    assert r.status_code == 200, r.text
    assert admin.put("/api/admin/site", json={"name": "E", "shortName": "E", "email": "x", "github": "javascript:alert(1)"}).status_code == 422

    tr = admin.get("/api/admin/texts/tr").json()
    tr["hero"]["intro"] = "Yeni tanıtım"
    n = len(tr["about"]["paragraphs"])
    tr["about"]["paragraphs"].append("Yeni paragraf")
    assert admin.put("/api/admin/texts/tr", json=tr).status_code == 200
    broken = dict(tr)
    broken.pop("hero")
    assert admin.put("/api/admin/texts/tr", json=broken).status_code == 422

    c = admin.get("/api/content").json()
    assert c["site"]["github"] == "https://github.com/me"
    assert c["site"]["linkedin"] is None
    assert c["i18n"]["tr"]["hero"]["intro"] == "Yeni tanıtım"
    assert len(c["i18n"]["tr"]["about"]["paragraphs"]) == n + 1


def _png() -> bytes:
    buf = io.BytesIO()
    Image.new("RGB", (40, 30), "blue").save(buf, "PNG")
    return buf.getvalue()


def test_projects_crud_with_image(admin):
    up = admin.post("/api/admin/media", files={"file": ("shot.png", _png(), "image/png")})
    assert up.status_code == 201, up.text
    media = up.json()
    assert (media["width"], media["height"]) == (40, 30)
    assert admin.post("/api/admin/media", files={"file": ("x.svg", b"<svg onload=alert(1)>", "image/svg+xml")}).status_code == 415

    body = {"slug": "new-one", "name_tr": "Yeni", "name_en": "New", "stack": ["Python", " "], "image_id": media["id"], "github": "https://github.com/x/y"}
    r = admin.post("/api/admin/projects", json=body)
    assert r.status_code == 201, r.text
    pid = r.json()["id"]
    assert admin.post("/api/admin/projects", json=body).status_code == 409

    c = admin.get("/api/content").json()
    p = c["projects"][-1]
    assert p["id"] == "new-one" and p["image"] == f"/api/media/{media['id']}" and p["stack"] == ["Python"]
    assert c["i18n"]["en"]["work"]["items"]["new-one"]["name"] == "New"
    img = admin.get(p["image"])
    assert img.status_code == 200 and img.headers["content-type"] == "image/png"

    ids = [x["id"] for x in admin.get("/api/admin/projects").json()]
    admin.post("/api/admin/projects/reorder", json={"ids": [pid] + [i for i in ids if i != pid]})
    assert admin.get("/api/content").json()["projects"][0]["id"] == "new-one"

    admin.put(f"/api/admin/projects/{pid}", json={**body, "visible": False})
    assert "new-one" not in [x["id"] for x in admin.get("/api/content").json()["projects"]]
    assert admin.delete(f"/api/admin/projects/{pid}").status_code == 204


def test_stack_groups(admin):
    r = admin.post("/api/admin/stack", json={"slug": "cloud", "label_tr": "Bulut", "label_en": "Cloud", "items": ["AWS", "GCP"]})
    assert r.status_code == 201
    c = admin.get("/api/content").json()
    assert c["stack"][-1] == {"id": "cloud", "items": ["AWS", "GCP"]}
    assert c["i18n"]["tr"]["stack"]["groups"]["cloud"] == "Bulut"


def test_contact_messages(admin):
    msg = {"name": "Ayşe", "email": "ayse@example.com", "body": "Merhaba, staj hakkında konuşabilir miyiz?"}
    assert admin.post("/api/messages", json=msg).status_code == 201
    assert admin.post("/api/messages", json={**msg, "website": "spam.biz"}).status_code == 201  # honeypot
    assert admin.post("/api/messages", json={**msg, "email": "nope"}).status_code == 422
    msgs = admin.get("/api/admin/messages").json()
    assert len(msgs) == 1 and not msgs[0]["is_read"]
    assert admin.get("/api/admin/stats").json()["unread"] == 1
    admin.patch(f"/api/admin/messages/{msgs[0]['id']}", json={"is_read": True})
    assert admin.get("/api/admin/stats").json()["unread"] == 0
    for _ in range(5):
        admin.post("/api/messages", json=msg)
    assert admin.post("/api/messages", json=msg).status_code == 429


def test_export_import_roundtrip(admin):
    doc = admin.get("/api/admin/export").json()
    doc["site"]["name"] = "Restored"
    assert admin.post("/api/admin/import", json=doc).status_code == 200
    assert admin.get("/api/content").json()["site"]["name"] == "Restored"


def test_password_change_invalidates_old_session(admin):
    old_cookie = admin.cookies.get("admin_session")
    r = admin.post("/api/auth/password", json={"current_password": "test-password-123", "new_password": "another-pass-456"})
    assert r.status_code == 200
    assert admin.get("/api/auth/me").status_code == 200  # this session got a fresh cookie
    admin.cookies.clear()
    admin.cookies.set("admin_session", old_cookie)
    assert admin.get("/api/auth/me").status_code == 401


def test_texts_fill_new_sections_from_seed(admin):
    """Texts saved before a section existed still come back complete, so the admin can save them."""
    from app.content import put_setting
    from app.db import SessionLocal

    with SessionLocal() as db:  # simulate texts saved by an older site version
        put_setting(db, "texts_tr", {"hero": {"title": "x"}})
        db.commit()
    r = admin.get("/api/admin/texts/tr")
    assert r.status_code == 200
    body = r.json()
    assert body["hero"]["title"] == "x"
    assert body["experience"]["journey"][0]["type"] == "education"
    assert admin.put("/api/admin/texts/tr", json=body).status_code == 200
    pub = admin.get("/api/content").json()
    assert pub["i18n"]["tr"]["experience"]["label"] == "Yolculuğum"


def test_admin_redirect_is_relative(client):
    """Behind the Vercel proxy the browser must stay on the site's domain."""
    for path in ("/admin", "/"):
        r = client.get(path, follow_redirects=False)
        assert r.status_code in (302, 307)
        assert r.headers["location"] == "/admin/"


def test_hero_intro_replaces_old_subtitle(admin):
    """A database seeded by an older version gets the new intro and no longer shows the old subtitle."""
    from app.content import put_setting
    from app.db import SessionLocal

    with SessionLocal() as db:
        put_setting(db, "texts_tr", {"hero": {"title": "x", "subtitle": "eski alt başlık"}})
        db.commit()
    hero = admin.get("/api/content").json()["i18n"]["tr"]["hero"]
    assert "subtitle" not in hero
    assert "OSTİM" in hero["intro"]
    assert "subtitle" not in admin.get("/api/admin/texts/tr").json()["hero"]
