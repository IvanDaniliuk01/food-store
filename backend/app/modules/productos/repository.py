"""Consultas sobre Producto."""

from collections.abc import Sequence

from sqlalchemy import func
from sqlalchemy.orm import selectinload
from sqlmodel import col, select

from app.core.base_repository import BaseRepository
from app.modules.productos.models import Producto


class ProductoRepository(BaseRepository[Producto]):
    model = Producto

    def get_activo(self, producto_id: int) -> Producto | None:
        producto = self.get_by_id(producto_id)
        return producto if producto is not None and producto.activo else None

    def search(
        self,
        search: str | None = None,
        categoria_id: int | None = None,
        disponible: bool | None = None,
        skip: int = 0,
        limit: int = 20,
    ) -> tuple[int, Sequence[Producto]]:
        """Productos activos filtrados; devuelve (total sin paginar, página)."""
        condiciones = [col(Producto.activo).is_(True)]
        if search:
            condiciones.append(col(Producto.nombre).icontains(search.strip(), autoescape=True))
        if categoria_id is not None:
            condiciones.append(col(Producto.categoria_id) == categoria_id)
        if disponible is not None:
            condiciones.append(col(Producto.disponible).is_(disponible))

        total = self.session.exec(select(func.count()).select_from(Producto).where(*condiciones)).one()
        items = self.session.exec(
            select(Producto)
            .where(*condiciones)
            .options(selectinload(Producto.categoria))  # type: ignore[arg-type]
            .order_by(col(Producto.nombre), col(Producto.id))
            .offset(skip)
            .limit(limit)
        ).all()
        return total, items

    def get_para_actualizar(self, producto_id: int) -> Producto | None:
        """Lee el producto bloqueando su fila hasta el commit (SELECT ... FOR UPDATE en PostgreSQL).

        Evita que dos pedidos simultáneos descuenten el mismo stock. SQLite ignora el bloqueo,
        pero allí las escrituras ya se serializan.
        """
        return self.session.get(Producto, producto_id, with_for_update=True)
