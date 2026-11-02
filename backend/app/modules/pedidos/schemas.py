"""Schemas de pedidos."""

from enum import Enum

from pydantic import field_validator
from sqlmodel import Field, SQLModel

from app.core.tiempo import UtcDatetime


class EstadoPedido(str, Enum):
    PENDIENTE = "PENDIENTE"
    EN_PREPARACION = "EN_PREPARACION"
    ENTREGADO = "ENTREGADO"
    CANCELADO = "CANCELADO"


class FormaPago(str, Enum):
    EFECTIVO = "EFECTIVO"
    TRANSFERENCIA = "TRANSFERENCIA"


class ItemPedidoCreate(SQLModel):
    producto_id: int
    cantidad: int = Field(ge=1)


class PedidoCreate(SQLModel):
    items: list[ItemPedidoCreate] = Field(min_length=1)
    forma_pago: FormaPago
    direccion_entrega: str = Field(min_length=5, max_length=200)
    notas: str | None = Field(default=None, max_length=300)

    @field_validator("direccion_entrega")
    @classmethod
    def _direccion(cls, valor: str) -> str:
        valor = valor.strip()
        if not 5 <= len(valor) <= 200:
            raise ValueError("La dirección de entrega debe tener entre 5 y 200 caracteres")
        return valor

    @field_validator("notas")
    @classmethod
    def _notas(cls, valor: str | None) -> str | None:
        if valor is None:
            return None
        return valor.strip() or None


class DetallePedidoRead(SQLModel):
    producto_id: int
    nombre_producto: str
    precio_unitario: float
    cantidad: int
    subtotal: float


class PedidoRead(SQLModel):
    id: int
    usuario_id: int
    # Campo extra (aditivo) para que el panel muestre quién hizo el pedido.
    usuario_username: str | None = None
    estado: EstadoPedido
    forma_pago: FormaPago
    direccion_entrega: str
    notas: str | None
    total: float
    created_at: UtcDatetime
    updated_at: UtcDatetime
    items: list[DetallePedidoRead]


class PedidosPaginados(SQLModel):
    total: int
    items: list[PedidoRead]


class CambioEstado(SQLModel):
    estado: EstadoPedido


class ResumenPedidos(SQLModel):
    pendientes: int
    en_preparacion: int
    entregados: int
    cancelados: int
    pedidos_hoy: int
    ingresos_entregados: float
