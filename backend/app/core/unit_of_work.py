"""Unit of Work base: una sesión por operación de negocio, commit o rollback al salir."""

from types import TracebackType
from typing import Self

from sqlmodel import Session

from app.core.database import session_factory


class UnitOfWork:
    """Abre la sesión en __enter__; en __exit__ hace commit (sin error) o rollback (con error) y cierra.

    Las subclases crean sus repositorios en `_crear_repositorios`, todos sobre la misma sesión.
    Ningún Service ni Router llama a `session.commit()`: el único commit está acá.
    """

    session: Session

    def __enter__(self) -> Self:
        self.session = session_factory()
        self._crear_repositorios()
        return self

    def _crear_repositorios(self) -> None:
        """Gancho para que cada módulo exponga sus repositorios."""

    def __exit__(
        self,
        exc_type: type[BaseException] | None,
        exc: BaseException | None,
        tb: TracebackType | None,
    ) -> None:
        try:
            if exc_type is None:
                self.session.commit()
            else:
                self.session.rollback()
        finally:
            self.session.close()

    def flush(self) -> None:
        """Envía los cambios pendientes sin confirmar (para obtener ids autogenerados)."""
        self.session.flush()

    def refresh(self, instancia: object) -> None:
        self.session.refresh(instancia)
