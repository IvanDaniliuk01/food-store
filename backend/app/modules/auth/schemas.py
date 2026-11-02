"""Schemas del módulo auth. El registro reutiliza UserCreate/UserPublic de usuarios."""

from sqlmodel import SQLModel


class MensajeRespuesta(SQLModel):
    message: str
