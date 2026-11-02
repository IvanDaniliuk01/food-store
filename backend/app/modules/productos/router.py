"""Endpoints de productos: lecturas públicas, escrituras solo admin."""

from fastapi import APIRouter, Depends, HTTPException, Query, Response, status

from app.core.deps import require_role
from app.modules.categorias.service import CategoriaNoEncontrada
from app.modules.productos.schemas import (
    ProductoCreate,
    ProductoRead,
    ProductosPaginados,
    ProductoStockUpdate,
    ProductoUpdate,
)
from app.modules.productos.service import ProductoNoEncontrado, ProductoService
from app.modules.productos.unit_of_work import ProductoUnitOfWork
from app.modules.usuarios.models import Usuario

router = APIRouter(prefix="/productos", tags=["Productos"])

solo_admin = require_role(["admin"])


def get_producto_service() -> ProductoService:
    return ProductoService(ProductoUnitOfWork())


def _no_encontrado(e: Exception) -> HTTPException:
    return HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail=str(e))


@router.get("", response_model=ProductosPaginados, summary="Listar productos activos (paginado)")
def listar_productos(
    skip: int = Query(0, ge=0),
    limit: int = Query(20, ge=1, le=100),
    search: str | None = Query(None, max_length=100, description="Busca en el nombre, sin distinguir mayúsculas"),
    categoria_id: int | None = Query(None),
    disponible: bool | None = Query(None),
    service: ProductoService = Depends(get_producto_service),
) -> ProductosPaginados:
    return service.listar(skip, limit, search, categoria_id, disponible)


@router.get("/{producto_id}", response_model=ProductoRead, summary="Detalle de producto con su categoría")
def obtener_producto(producto_id: int, service: ProductoService = Depends(get_producto_service)) -> ProductoRead:
    try:
        return service.obtener(producto_id)
    except ProductoNoEncontrado as e:
        raise _no_encontrado(e) from e


@router.post("", response_model=ProductoRead, status_code=status.HTTP_201_CREATED, summary="Crear producto")
def crear_producto(
    datos: ProductoCreate,
    _: Usuario = Depends(solo_admin),
    service: ProductoService = Depends(get_producto_service),
) -> ProductoRead:
    try:
        return service.crear(datos)
    except CategoriaNoEncontrada as e:
        raise _no_encontrado(e) from e


@router.put("/{producto_id}", response_model=ProductoRead, summary="Actualizar producto (parcial)")
def actualizar_producto(
    producto_id: int,
    datos: ProductoUpdate,
    _: Usuario = Depends(solo_admin),
    service: ProductoService = Depends(get_producto_service),
) -> ProductoRead:
    try:
        return service.actualizar(producto_id, datos)
    except (ProductoNoEncontrado, CategoriaNoEncontrada) as e:
        raise _no_encontrado(e) from e


@router.patch("/{producto_id}/stock", response_model=ProductoRead, summary="Actualizar stock y disponibilidad")
def actualizar_stock(
    producto_id: int,
    datos: ProductoStockUpdate,
    _: Usuario = Depends(solo_admin),
    service: ProductoService = Depends(get_producto_service),
) -> ProductoRead:
    try:
        return service.actualizar_stock(producto_id, datos)
    except ProductoNoEncontrado as e:
        raise _no_encontrado(e) from e


@router.delete("/{producto_id}", status_code=status.HTTP_204_NO_CONTENT, summary="Baja lógica de producto")
def eliminar_producto(
    producto_id: int,
    _: Usuario = Depends(solo_admin),
    service: ProductoService = Depends(get_producto_service),
) -> Response:
    try:
        service.eliminar(producto_id)
    except ProductoNoEncontrado as e:
        raise _no_encontrado(e) from e
    return Response(status_code=status.HTTP_204_NO_CONTENT)
