"""Endpoints de pedidos. /resumen se declara antes de /{pedido_id}."""

from fastapi import APIRouter, Depends, HTTPException, Query, status

from app.core.deps import get_current_active_user, require_role
from app.modules.pedidos.schemas import (
    CambioEstado,
    EstadoPedido,
    PedidoCreate,
    PedidoRead,
    PedidosPaginados,
    ResumenPedidos,
)
from app.modules.pedidos.service import (
    PedidoAjeno,
    PedidoNoCancelable,
    PedidoNoEncontrado,
    PedidoService,
    ProductoNoDisponible,
    ProductoNoEncontrado,
    ProductoRepetido,
    StockInsuficiente,
    TransicionInvalida,
)
from app.modules.pedidos.unit_of_work import PedidoUnitOfWork
from app.modules.usuarios.models import Usuario

router = APIRouter(prefix="/pedidos", tags=["Pedidos"])

solo_admin = require_role(["admin"])

# Traducción de excepciones de dominio a códigos HTTP.
_CODIGOS: dict[type[Exception], int] = {
    PedidoNoEncontrado: status.HTTP_404_NOT_FOUND,
    ProductoNoEncontrado: status.HTTP_404_NOT_FOUND,
    PedidoAjeno: status.HTTP_403_FORBIDDEN,
    StockInsuficiente: status.HTTP_400_BAD_REQUEST,
    ProductoNoDisponible: status.HTTP_400_BAD_REQUEST,
    ProductoRepetido: status.HTTP_400_BAD_REQUEST,
    TransicionInvalida: status.HTTP_400_BAD_REQUEST,
    PedidoNoCancelable: status.HTTP_400_BAD_REQUEST,
}
_ERRORES_DE_DOMINIO = tuple(_CODIGOS)


def _a_http(e: Exception) -> HTTPException:
    return HTTPException(status_code=_CODIGOS[type(e)], detail=str(e))


def get_pedido_service() -> PedidoService:
    return PedidoService(PedidoUnitOfWork())


@router.post("", response_model=PedidoRead, status_code=status.HTTP_201_CREATED, summary="Crear pedido desde el carrito")
def crear_pedido(
    datos: PedidoCreate,
    usuario: Usuario = Depends(get_current_active_user),
    service: PedidoService = Depends(get_pedido_service),
) -> PedidoRead:
    try:
        return service.crear(datos, usuario)
    except _ERRORES_DE_DOMINIO as e:
        raise _a_http(e) from e


@router.get("", response_model=PedidosPaginados, summary="Pedidos propios (user) o todos (admin)")
def listar_pedidos(
    skip: int = Query(0, ge=0),
    limit: int = Query(20, ge=1, le=100),
    estado: EstadoPedido | None = Query(None),
    propios: bool = Query(False, description="Solo los pedidos del usuario de la sesión (lo usa «Mis pedidos» del admin)"),
    usuario: Usuario = Depends(get_current_active_user),
    service: PedidoService = Depends(get_pedido_service),
) -> PedidosPaginados:
    return service.listar(usuario, skip, limit, estado, propios)


@router.get("/resumen", response_model=ResumenPedidos, summary="Indicadores del panel")
def resumen_pedidos(
    _: Usuario = Depends(solo_admin),
    service: PedidoService = Depends(get_pedido_service),
) -> ResumenPedidos:
    return service.resumen()


@router.get("/{pedido_id}", response_model=PedidoRead, summary="Detalle con sus líneas (dueño o admin)")
def obtener_pedido(
    pedido_id: int,
    usuario: Usuario = Depends(get_current_active_user),
    service: PedidoService = Depends(get_pedido_service),
) -> PedidoRead:
    try:
        return service.obtener(pedido_id, usuario)
    except _ERRORES_DE_DOMINIO as e:
        raise _a_http(e) from e


@router.patch("/{pedido_id}/estado", response_model=PedidoRead, summary="Avanzar o cancelar (admin)")
def cambiar_estado(
    pedido_id: int,
    cambio: CambioEstado,
    _: Usuario = Depends(solo_admin),
    service: PedidoService = Depends(get_pedido_service),
) -> PedidoRead:
    try:
        return service.cambiar_estado(pedido_id, cambio)
    except _ERRORES_DE_DOMINIO as e:
        raise _a_http(e) from e


@router.patch("/{pedido_id}/cancelar", response_model=PedidoRead, summary="Cancelar pedido propio en PENDIENTE")
def cancelar_pedido(
    pedido_id: int,
    usuario: Usuario = Depends(get_current_active_user),
    service: PedidoService = Depends(get_pedido_service),
) -> PedidoRead:
    try:
        return service.cancelar(pedido_id, usuario)
    except _ERRORES_DE_DOMINIO as e:
        raise _a_http(e) from e
