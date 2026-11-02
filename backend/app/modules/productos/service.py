"""Reglas de productos: categoría activa, stock y disponibilidad, baja lógica."""

from app.modules.categorias.service import CategoriaNoEncontrada
from app.modules.productos.models import Producto
from app.modules.productos.schemas import (
    ProductoCreate,
    ProductoRead,
    ProductosPaginados,
    ProductoStockUpdate,
    ProductoUpdate,
)
from app.modules.productos.unit_of_work import ProductoUnitOfWork

# Campos obligatorios del modelo: un null explícito en el PUT se ignora en lugar de borrarlos.
_CAMPOS_OBLIGATORIOS = {"nombre", "precio_base", "stock", "disponible", "categoria_id"}


class ProductoNoEncontrado(Exception):
    def __init__(self, producto_id: int) -> None:
        super().__init__(f"Producto {producto_id} no encontrado")


class ProductoService:
    def __init__(self, uow: ProductoUnitOfWork) -> None:
        self.uow = uow

    def listar(
        self,
        skip: int,
        limit: int,
        search: str | None,
        categoria_id: int | None,
        disponible: bool | None,
    ) -> ProductosPaginados:
        with self.uow as uow:
            total, items = uow.productos.search(search, categoria_id, disponible, skip, limit)
            return ProductosPaginados(total=total, items=[ProductoRead.model_validate(p) for p in items])

    def obtener(self, producto_id: int) -> ProductoRead:
        with self.uow as uow:
            return ProductoRead.model_validate(self._activo_o_error(uow, producto_id))

    def crear(self, datos: ProductoCreate) -> ProductoRead:
        with self.uow as uow:
            self._validar_categoria(uow, datos.categoria_id)
            producto = uow.productos.add(Producto(**datos.model_dump()))
            uow.refresh(producto)
            return ProductoRead.model_validate(producto)

    def actualizar(self, producto_id: int, datos: ProductoUpdate) -> ProductoRead:
        with self.uow as uow:
            producto = self._activo_o_error(uow, producto_id)
            cambios = {
                campo: valor
                for campo, valor in datos.model_dump(exclude_unset=True).items()
                if not (valor is None and campo in _CAMPOS_OBLIGATORIOS)
            }
            # Solo se valida la categoría cuando el PUT la cambia («nueva categoría»).
            if "categoria_id" in cambios and cambios["categoria_id"] != producto.categoria_id:
                self._validar_categoria(uow, cambios["categoria_id"])
            for campo, valor in cambios.items():
                setattr(producto, campo, valor)
            uow.flush()
            uow.refresh(producto)
            return ProductoRead.model_validate(producto)

    def actualizar_stock(self, producto_id: int, datos: ProductoStockUpdate) -> ProductoRead:
        with self.uow as uow:
            producto = self._activo_o_error(uow, producto_id)
            if datos.stock is not None:
                producto.stock = datos.stock
            if datos.disponible is not None:
                producto.disponible = datos.disponible
            uow.flush()
            return ProductoRead.model_validate(producto)

    def eliminar(self, producto_id: int) -> None:
        """Baja lógica: el producto deja de verse y venderse; sus líneas de pedido se conservan."""
        with self.uow as uow:
            self._activo_o_error(uow, producto_id).activo = False

    @staticmethod
    def _activo_o_error(uow: ProductoUnitOfWork, producto_id: int) -> Producto:
        producto = uow.productos.get_activo(producto_id)
        if producto is None:
            raise ProductoNoEncontrado(producto_id)
        return producto

    @staticmethod
    def _validar_categoria(uow: ProductoUnitOfWork, categoria_id: int) -> None:
        if uow.categorias.get_activa(categoria_id) is None:
            raise CategoriaNoEncontrada(categoria_id)
