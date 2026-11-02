"""Tabla Categoria."""

from typing import TYPE_CHECKING

from sqlmodel import Field, Relationship, SQLModel

if TYPE_CHECKING:
    from app.modules.productos.models import Producto


class Categoria(SQLModel, table=True):
    """Agrupa productos. Baja lógica con `activo`; el nombre sigue reservado aunque esté inactiva."""

    id: int | None = Field(default=None, primary_key=True)
    nombre: str = Field(max_length=100, unique=True)
    descripcion: str | None = Field(default=None, max_length=500)
    activo: bool = Field(default=True)

    productos: list["Producto"] = Relationship(back_populates="categoria")
