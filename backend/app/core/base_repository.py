"""Repositorio genérico: acceso a datos sin reglas de negocio."""

from collections.abc import Sequence
from typing import Generic, TypeVar

from sqlmodel import Session, SQLModel, select

T = TypeVar("T", bound=SQLModel)


class BaseRepository(Generic[T]):
    """Operaciones comunes sobre una tabla SQLModel."""

    model: type[T]

    def __init__(self, session: Session) -> None:
        self.session = session

    def get_by_id(self, id: int) -> T | None:
        return self.session.get(self.model, id)

    def get_all(self, skip: int = 0, limit: int = 100) -> Sequence[T]:
        return self.session.exec(select(self.model).offset(skip).limit(limit)).all()

    def add(self, instancia: T) -> T:
        self.session.add(instancia)
        self.session.flush()
        return instancia

    def delete(self, instancia: T) -> None:
        """Borrado físico. El dominio usa baja lógica; se conserva por completitud de la base."""
        self.session.delete(instancia)
        self.session.flush()
