import logging
import smtplib
from email.message import EmailMessage

from fastapi import APIRouter, BackgroundTasks, Depends, HTTPException, Request, Response
from sqlalchemy.orm import Session

from ..config import get_settings
from ..content import build_public_content
from ..db import SessionLocal, get_db
from ..models import Media, Message
from ..schemas import MessageIn
from ..security import RateLimiter, client_ip

router = APIRouter(prefix="/api", tags=["public"])
log = logging.getLogger(__name__)
message_limiter = RateLimiter(limit=5, window_s=600)


@router.get("/content")
def content(response: Response, db: Session = Depends(get_db)):
    # Short cache so edits in the admin show up within a minute at most.
    response.headers["Cache-Control"] = "public, max-age=30"
    return build_public_content(db)


@router.get("/media/{media_id}")
def media(media_id: int):
    with SessionLocal() as db:
        m = db.get(Media, media_id)
        if not m:
            raise HTTPException(404, "Bulunamadı")
        return Response(
            m.data,
            media_type=m.content_type,
            headers={"Cache-Control": "public, max-age=31536000, immutable", "X-Content-Type-Options": "nosniff"},
        )


def _notify(msg_id: int) -> None:
    s = get_settings()
    if not (s.notify_email and s.smtp_host):
        return
    with SessionLocal() as db:
        m = db.get(Message, msg_id)
        if not m:
            return
        em = EmailMessage()
        em["Subject"] = f"Portfolyo: yeni mesaj, {m.name}"
        em["From"] = s.smtp_user or s.notify_email
        em["To"] = s.notify_email
        em["Reply-To"] = m.email
        em.set_content(f"{m.name} <{m.email}>\n{m.subject}\n\n{m.body}")
    try:
        with smtplib.SMTP(s.smtp_host, s.smtp_port, timeout=15) as smtp:
            smtp.starttls()
            if s.smtp_user and s.smtp_password:
                smtp.login(s.smtp_user, s.smtp_password)
            smtp.send_message(em)
    except Exception:  # a failed notification must never lose the message itself
        log.exception("Could not send notification email")


@router.post("/messages", status_code=201)
def send_message(data: MessageIn, request: Request, tasks: BackgroundTasks, db: Session = Depends(get_db)):
    message_limiter.check(client_ip(request))
    if data.website:  # honeypot filled: pretend success, store nothing
        return {"ok": True}
    m = Message(
        name=data.name.strip(),
        email=str(data.email),
        subject=data.subject.strip(),
        body=data.body.strip(),
        lang=data.lang if data.lang in ("tr", "en") else "tr",
    )
    db.add(m)
    db.commit()
    tasks.add_task(_notify, m.id)
    return {"ok": True}
