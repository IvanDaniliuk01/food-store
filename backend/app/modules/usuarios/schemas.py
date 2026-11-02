"""Schemas de entrada y salida de usuarios (nunca exponen hashed_password)."""

from pydantic import EmailStr
from sqlmodel import Field, SQLModel

from app.core.tiempo import UtcDatetime


class UserCreate(SQLModel):
    username: str = Field(min_length=3, max_length=50, regex=r"^[A-Za-z0-9._-]+$")
    full_name: str = Field(min_length=2, max_length=100)
    email: EmailStr
    password: str = Field(min_length=8, max_length=72)  # bcrypt solo usa los primeros 72 bytes


class UserPublic(SQLModel):
    id: int
    username: str
    full_name: str
    email: str
    role: str
    disabled: bool
    created_at: UtcDatetime
