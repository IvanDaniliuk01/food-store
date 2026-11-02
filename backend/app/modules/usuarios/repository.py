"""Consultas sobre Usuario."""

from collections.abc import Sequence

from sqlalchemy import func
from sqlmodel import select

from app.core.base_repository import BaseRepository
from app.modules.usuarios.models import Usuario


class UsuarioRepository(BaseRepository[Usuario]):
    model = Usuario

    def get_by_username(self, username: str) -> Usuario | None:
        return self.session.exec(select(Usuario).where(Usuario.username == username)).first()

    def get_by_email(self, email: str) -> Usuario | None:
        # El email se compara sin distinguir mayúsculas (los emails se guardan en minúsculas).
        return self.session.exec(select(Usuario).where(func.lower(Usuario.email) == email.lower())).first()

    def list_all(self) -> Sequence[Usuario]:
        return self.session.exec(select(Usuario).order_by(Usuario.username)).all()
