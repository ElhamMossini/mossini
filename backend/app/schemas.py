import re
from datetime import datetime

from pydantic import BaseModel, ConfigDict, EmailStr, Field, field_validator

SLUG_RE = re.compile(r"^[a-z0-9][a-z0-9-]{0,62}$")


def _url_or_none(v: str | None) -> str | None:
    if v is None:
        return None
    v = v.strip()
    if not v:
        return None
    if not re.match(r"^(https?://|mailto:)", v, re.I):
        raise ValueError("Bağlantı http://, https:// veya mailto: ile başlamalı")
    return v


def _check_slug(v: str) -> str:
    v = v.strip().lower()
    if not SLUG_RE.match(v):
        raise ValueError("Kısa ad yalnızca küçük harf, rakam ve tire içerebilir")
    return v


class LoginIn(BaseModel):
    username: str = Field(max_length=64)
    password: str = Field(max_length=256)


class PasswordChangeIn(BaseModel):
    current_password: str = Field(max_length=256)
    new_password: str = Field(min_length=10, max_length=256)


class SiteIn(BaseModel):
    model_config = ConfigDict(extra="allow")
    name: str = Field(min_length=1, max_length=120)
    shortName: str = Field(min_length=1, max_length=80)
    email: EmailStr
    github: str | None = None
    linkedin: str | None = None

    _links = field_validator("github", "linkedin")(_url_or_none)


class ProjectIn(BaseModel):
    slug: str
    visible: bool = True
    name_tr: str = Field(min_length=1, max_length=200)
    name_en: str = Field(default="", max_length=200)
    kind_tr: str = Field(default="", max_length=300)
    kind_en: str = Field(default="", max_length=300)
    description_tr: str = Field(default="", max_length=5000)
    description_en: str = Field(default="", max_length=5000)
    stack: list[str] = Field(default_factory=list, max_length=30)
    github: str | None = None
    demo: str | None = None
    image_id: int | None = None
    tint: str = Field(default="#3a5bff", max_length=32)
    soft: str = Field(default="linear-gradient(140deg,#dfe5ff 0%,#b9c6ff 100%)", max_length=300)

    _links = field_validator("github", "demo")(_url_or_none)

    _slug = field_validator("slug")(_check_slug)

    @field_validator("stack")
    @classmethod
    def _stack(cls, v: list[str]) -> list[str]:
        return [s.strip()[:60] for s in v if s.strip()]

    @field_validator("soft")
    @classmethod
    def _soft(cls, v: str) -> str:
        # Used as an inline CSS background; only allow colours and gradients.
        if not re.fullmatch(r"[#a-zA-Z0-9(),.%\s-]+", v):
            raise ValueError("Geçersiz arka plan değeri")
        return v

    @field_validator("tint")
    @classmethod
    def _tint(cls, v: str) -> str:
        if not re.fullmatch(r"#[0-9a-fA-F]{3,8}", v):
            raise ValueError("Renk #rrggbb biçiminde olmalı")
        return v


class ProjectOut(ProjectIn):
    model_config = ConfigDict(from_attributes=True)
    id: int
    position: int
    updated_at: datetime


class StackGroupIn(BaseModel):
    slug: str
    label_tr: str = Field(min_length=1, max_length=200)
    label_en: str = Field(default="", max_length=200)
    items: list[str] = Field(default_factory=list, max_length=60)

    _slug = field_validator("slug")(_check_slug)

    @field_validator("items")
    @classmethod
    def _items(cls, v: list[str]) -> list[str]:
        return [s.strip()[:60] for s in v if s.strip()]


class StackGroupOut(StackGroupIn):
    model_config = ConfigDict(from_attributes=True)
    id: int
    position: int


class ReorderIn(BaseModel):
    ids: list[int]


class MessageIn(BaseModel):
    name: str = Field(min_length=1, max_length=120)
    email: EmailStr
    subject: str = Field(default="", max_length=200)
    body: str = Field(min_length=5, max_length=5000)
    lang: str = Field(default="tr", max_length=8)
    # Honeypot: real visitors never fill this hidden field.
    website: str = Field(default="", max_length=200)


class MessageOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: int
    name: str
    email: str
    subject: str
    body: str
    lang: str
    is_read: bool
    created_at: datetime


class MessagePatch(BaseModel):
    is_read: bool


class MediaOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: int
    filename: str
    content_type: str
    width: int
    height: int
    size: int
    created_at: datetime
    url: str = ""
