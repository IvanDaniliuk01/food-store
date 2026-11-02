"""Reglas de pedidos (RN-01 a RN-06), máquina de estados y resumen."""

from datetime import datetime, time, timedelta, timezone
from zoneinfo import ZoneInfo

from app.core.config import settings
from app.core.tiempo import ahora_utc
from app.modules.pedidos.models import DetallePedido, Pedido
from app.modules.pedidos.schemas import (
    CambioEstado,
    EstadoPedido,
    PedidoCreate,
    PedidoRead,
    PedidosPaginados,
    ResumenPedidos,
)
from app.modules.pedidos.unit_of_work import PedidoUnitOfWork
from app.modules.usuarios.models import Usuario

# RN-02: mapa de transiciones válidas. Los estados terminales no tienen salida.
TRANSICIONES: dict[EstadoPedido, set[EstadoPedido]] = {
    EstadoPedido.PENDIENTE: {EstadoPedido.EN_PREPARACION, EstadoPedido.CANCELADO},
    EstadoPedido.EN_PREPARACION: {EstadoPedido.ENTREGADO, EstadoPedido.CANCELADO},
    EstadoPedido.ENTREGADO: set(),
    EstadoPedido.CANCELADO: set(),
}


# ---- Excepciones de dominio (el Router las traduce a códigos HTTP) ----


class PedidoNoEncontrado(Exception):
    def __init__(self, pedido_id: int) -> None:
        super().__init__(f"Pedido {pedido_id} no encontrado")


class PedidoAjeno(Exception):
    def __init__(self) -> None:
        super().__init__("El pedido pertenece a otro usuario")


class ProductoNoEncontrado(Exception):
    def __init__(self, producto_id: int) -> None:
        super().__init__(f"Producto {producto_id} no encontrado o dado de baja")


class ProductoNoDisponible(Exception):
    def __init__(self, nombre: str) -> None:
        super().__init__(f"El producto «{nombre}» no está disponible")


class StockInsuficiente(Exception):
    def __init__(self, nombre: str, stock: int, pedido: int) -> None:
        super().__init__(f"Stock insuficiente para «{nombre}»: hay {stock} y se pidieron {pedido}")


class ProductoRepetido(Exception):
    def __init__(self, producto_id: int) -> None:
        super().__init__(f"El producto {producto_id} está repetido en el pedido; sumá las cantidades en un solo ítem")


class TransicionInvalida(Exception):
    def __init__(self, actual: str, nuevo: str) -> None:
        super().__init__(f"Transición inválida: un pedido {actual} no puede pasar a {nuevo}")


class PedidoNoCancelable(Exception):
    def __init__(self, estado: str) -> None:
        super().__init__(f"Solo se puede cancelar un pedido PENDIENTE (este está {estado})")


def _redondear(monto: float) -> float:
    return round(monto + 0.0, 2)


class PedidoService:
    def __init__(self, uow: PedidoUnitOfWork) -> None:
        self.uow = uow

    # ---- RN-01: creación transaccional ----

    def crear(self, datos: PedidoCreate, usuario: Usuario) -> PedidoRead:
        with self.uow as uow:
            vistos: set[int] = set()
            for item in datos.items:
                if item.producto_id in vistos:
                    raise ProductoRepetido(item.producto_id)
                vistos.add(item.producto_id)

            pedido = Pedido(
                usuario_id=usuario.id,
                estado=EstadoPedido.PENDIENTE.value,
                forma_pago=datos.forma_pago.value,
                direccion_entrega=datos.direccion_entrega,
                notas=datos.notas,
                total=0,
            )
            uow.pedidos.add(pedido)

            total = 0.0
            for item in datos.items:
                # En la misma iteración: verificar, descontar y crear la línea.
                producto = uow.productos.get_para_actualizar(item.producto_id)
                if producto is None or not producto.activo:
                    raise ProductoNoEncontrado(item.producto_id)
                if not producto.disponible:
                    raise ProductoNoDisponible(producto.nombre)
                if producto.stock < item.cantidad:
                    raise StockInsuficiente(producto.nombre, producto.stock, item.cantidad)

                producto.stock -= item.cantidad
                subtotal = _redondear(producto.precio_base * item.cantidad)
                pedido.items.append(
                    DetallePedido(
                        producto_id=producto.id,
                        cantidad=item.cantidad,
                        nombre_producto=producto.nombre,  # copia: no cambia si se edita el producto
                        precio_unitario=producto.precio_base,
                        subtotal=subtotal,
                    )
                )
                total += subtotal

            pedido.total = _redondear(total)
            uow.flush()
            return self._a_read(uow, pedido.id)  # type: ignore[arg-type]

    # ---- Lecturas (RN-04) ----

    def listar(
        self, usuario: Usuario, skip: int, limit: int, estado: EstadoPedido | None, propios: bool = False
    ) -> PedidosPaginados:
        """El cliente ve solo los suyos; el admin, todos (o solo los suyos con propios=True)."""
        with self.uow as uow:
            usuario_id = None if usuario.role == "admin" and not propios else usuario.id
            total, pedidos = uow.pedidos.list_by_usuario(
                usuario_id, estado.value if estado else None, skip, limit
            )
            return PedidosPaginados(total=total, items=[self._a_schema(p) for p in pedidos])

    def obtener(self, pedido_id: int, usuario: Usuario) -> PedidoRead:
        with self.uow as uow:
            pedido = self._pedido_o_error(uow, pedido_id)
            if usuario.role != "admin" and pedido.usuario_id != usuario.id:
                raise PedidoAjeno()
            return self._a_schema(pedido)

    # ---- RN-02 y RN-03: cambios de estado ----

    def cambiar_estado(self, pedido_id: int, cambio: CambioEstado) -> PedidoRead:
        """Admin: avanza o cancela desde cualquier estado no terminal según el mapa."""
        with self.uow as uow:
            pedido = self._pedido_o_error(uow, pedido_id)
            self._aplicar_transicion(uow, pedido, cambio.estado)
            return self._a_read(uow, pedido_id)

    def cancelar(self, pedido_id: int, usuario: Usuario) -> PedidoRead:
        """Dueño: cancela su propio pedido solo desde PENDIENTE (RN-04)."""
        with self.uow as uow:
            pedido = self._pedido_o_error(uow, pedido_id)
            if pedido.usuario_id != usuario.id:
                raise PedidoAjeno()
            if pedido.estado != EstadoPedido.PENDIENTE.value:
                raise PedidoNoCancelable(pedido.estado)
            self._aplicar_transicion(uow, pedido, EstadoPedido.CANCELADO)
            return self._a_read(uow, pedido_id)

    def _aplicar_transicion(self, uow: PedidoUnitOfWork, pedido: Pedido, nuevo: EstadoPedido) -> None:
        actual = EstadoPedido(pedido.estado)
        # Se valida antes de modificar nada.
        if nuevo not in TRANSICIONES[actual]:
            raise TransicionInvalida(actual.value, nuevo.value)
        if nuevo is EstadoPedido.CANCELADO:
            # RN-03: restitución en la misma transacción que el cambio de estado,
            # aunque el producto haya sido dado de baja después.
            for linea in pedido.items:
                producto = uow.productos.get_para_actualizar(linea.producto_id)
                if producto is not None:
                    producto.stock += linea.cantidad
        pedido.estado = nuevo.value
        pedido.updated_at = ahora_utc()
        uow.flush()

    # ---- Resumen para el panel ----

    def resumen(self) -> ResumenPedidos:
        zona = ZoneInfo(settings.TIMEZONE)
        hoy = datetime.now(zona).date()
        # Medianoche local convertida a UTC (en SQLite las fechas se guardan como UTC sin zona).
        desde = datetime.combine(hoy, time.min, tzinfo=zona).astimezone(timezone.utc)
        hasta = datetime.combine(hoy + timedelta(days=1), time.min, tzinfo=zona).astimezone(timezone.utc)
        with self.uow as uow:
            conteos = uow.pedidos.count_by_estado()
            return ResumenPedidos(
                pendientes=conteos.get(EstadoPedido.PENDIENTE.value, 0),
                en_preparacion=conteos.get(EstadoPedido.EN_PREPARACION.value, 0),
                entregados=conteos.get(EstadoPedido.ENTREGADO.value, 0),
                cancelados=conteos.get(EstadoPedido.CANCELADO.value, 0),
                pedidos_hoy=uow.pedidos.count_creados_entre(desde, hasta),
                ingresos_entregados=_redondear(uow.pedidos.sum_total_by_estado(EstadoPedido.ENTREGADO.value)),
            )

    # ---- Auxiliares ----

    @staticmethod
    def _pedido_o_error(uow: PedidoUnitOfWork, pedido_id: int) -> Pedido:
        pedido = uow.pedidos.get_con_items(pedido_id)
        if pedido is None:
            raise PedidoNoEncontrado(pedido_id)
        return pedido

    def _a_read(self, uow: PedidoUnitOfWork, pedido_id: int) -> PedidoRead:
        uow.session.expire_all()
        return self._a_schema(self._pedido_o_error(uow, pedido_id))

    @staticmethod
    def _a_schema(pedido: Pedido) -> PedidoRead:
        return PedidoRead.model_validate(pedido, update={"usuario_username": pedido.usuario.username})
