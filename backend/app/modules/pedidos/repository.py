"""Consultas sobre Pedido."""

from collections.abc import Sequence
from datetime import datetime

from sqlalchemy import func
from sqlalchemy.orm import selectinload
from sqlmodel import col, select

from app.core.base_repository import BaseRepository
from app.modules.pedidos.models import Pedido


class PedidoRepository(BaseRepository[Pedido]):
    model = Pedido

    def get_con_items(self, pedido_id: int) -> Pedido | None:
        return self.session.exec(
            select(Pedido)
            .where(Pedido.id == pedido_id)
            .options(selectinload(Pedido.items), selectinload(Pedido.usuario))  # type: ignore[arg-type]
        ).first()

    def list_by_usuario(
        self, usuario_id: int | None, estado: str | None = None, skip: int = 0, limit: int = 20
    ) -> tuple[int, Sequence[Pedido]]:
        """Pedidos de un usuario (o de todos si usuario_id es None), del más nuevo al más viejo."""
        condiciones = []
        if usuario_id is not None:
            condiciones.append(col(Pedido.usuario_id) == usuario_id)
        if estado is not None:
            condiciones.append(col(Pedido.estado) == estado)
        total = self.session.exec(select(func.count()).select_from(Pedido).where(*condiciones)).one()
        items = self.session.exec(
            select(Pedido)
            .where(*condiciones)
            .options(selectinload(Pedido.items), selectinload(Pedido.usuario))  # type: ignore[arg-type]
            .order_by(col(Pedido.created_at).desc(), col(Pedido.id).desc())
            .offset(skip)
            .limit(limit)
        ).all()
        return total, items

    def count_by_estado(self) -> dict[str, int]:
        filas = self.session.exec(select(Pedido.estado, func.count()).group_by(Pedido.estado)).all()
        return {estado: cantidad for estado, cantidad in filas}

    def count_creados_entre(self, desde: datetime, hasta: datetime) -> int:
        return self.session.exec(
            select(func.count())
            .select_from(Pedido)
            .where(col(Pedido.created_at) >= desde, col(Pedido.created_at) < hasta)
        ).one()

    def sum_total_by_estado(self, estado: str) -> float:
        suma = self.session.exec(select(func.sum(Pedido.total)).where(Pedido.estado == estado)).one()
        return float(suma or 0)
