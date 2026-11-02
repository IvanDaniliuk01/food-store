"""Consultas sobre Categoria."""

from collections.abc import Sequence

from sqlmodel import select

from app.core.base_repository import BaseRepository
from app.modules.categorias.models import Categoria


def normalizar_nombre(nombre: str) -> str:
    """Forma canónica para comparar nombres sin distinguir mayúsculas (ADR 0001)."""
    return " ".join(nombre.split()).casefold()


class CategoriaRepository(BaseRepository[Categoria]):
    model = Categoria

    def get_by_nombre(self, nombre: str) -> Categoria | None:
        """Busca entre todas las categorías, también las dadas de baja (no liberan el nombre).

        Se compara en Python con casefold porque el lower() de SQLite no pliega la Ñ ni las tildes.
        """
        buscado = normalizar_nombre(nombre)
        for categoria in self.session.exec(select(Categoria)).all():
            if normalizar_nombre(categoria.nombre) == buscado:
                return categoria
        return None

    def list_activas(self) -> Sequence[Categoria]:
        return self.session.exec(
            select(Categoria).where(Categoria.activo == True).order_by(Categoria.nombre)  # noqa: E712
        ).all()

    def get_activa(self, categoria_id: int) -> Categoria | None:
        categoria = self.get_by_id(categoria_id)
        return categoria if categoria is not None and categoria.activo else None
