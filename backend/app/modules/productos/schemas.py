"""Schemas de productos."""

from pydantic import field_validator, model_validator
from sqlmodel import Field, SQLModel

from app.modules.categorias.schemas import CategoriaRead


def _validar_nombre(valor: str | None) -> str | None:
    if valor is None:
        return None
    valor = valor.strip()
    if not 2 <= len(valor) <= 150:
        raise ValueError("El nombre debe tener entre 2 y 150 caracteres")
    return valor


def _validar_precio(valor: float | None) -> float | None:
    if valor is None:
        return None
    if round(valor, 2) != valor:
        raise ValueError("El precio admite como máximo 2 decimales")
    return valor


def _limpiar_texto(valor: str | None) -> str | None:
    if valor is None:
        return None
    valor = valor.strip()
    return valor or None


def _validar_imagen(valor: str | None) -> str | None:
    valor = _limpiar_texto(valor)
    if valor is not None and not valor.lower().startswith(("http://", "https://")):
        raise ValueError("La URL de la imagen debe empezar con http:// o https://")
    return valor


class ProductoCreate(SQLModel):
    nombre: str = Field(min_length=2, max_length=150)
    descripcion: str | None = Field(default=None, max_length=500)
    precio_base: float = Field(ge=0)
    imagen_url: str | None = Field(default=None, max_length=500)
    stock: int = Field(default=0, ge=0)
    disponible: bool = True
    categoria_id: int

    _nombre = field_validator("nombre")(_validar_nombre)
    _precio = field_validator("precio_base")(_validar_precio)
    _descripcion = field_validator("descripcion")(_limpiar_texto)
    _imagen = field_validator("imagen_url")(_validar_imagen)


class ProductoUpdate(SQLModel):
    """Actualización parcial: solo se modifican los campos enviados."""

    nombre: str | None = Field(default=None, min_length=2, max_length=150)
    descripcion: str | None = Field(default=None, max_length=500)
    precio_base: float | None = Field(default=None, ge=0)
    imagen_url: str | None = Field(default=None, max_length=500)
    stock: int | None = Field(default=None, ge=0)
    disponible: bool | None = None
    categoria_id: int | None = None

    _nombre = field_validator("nombre")(_validar_nombre)
    _precio = field_validator("precio_base")(_validar_precio)
    _descripcion = field_validator("descripcion")(_limpiar_texto)
    _imagen = field_validator("imagen_url")(_validar_imagen)


class ProductoStockUpdate(SQLModel):
    stock: int | None = Field(default=None, ge=0)
    disponible: bool | None = None

    @model_validator(mode="after")
    def _al_menos_un_campo(self) -> "ProductoStockUpdate":
        if self.stock is None and self.disponible is None:
            raise ValueError("Enviá stock, disponible o ambos")
        return self


class ProductoRead(SQLModel):
    id: int
    nombre: str
    descripcion: str | None
    precio_base: float
    imagen_url: str | None
    stock: int
    disponible: bool
    activo: bool
    categoria_id: int
    categoria: CategoriaRead


class ProductosPaginados(SQLModel):
    total: int
    items: list[ProductoRead]
