"""Schemas de categorías."""

from pydantic import field_validator
from sqlmodel import Field, SQLModel


def _limpiar_opcional(valor: str | None) -> str | None:
    if valor is None:
        return None
    valor = valor.strip()
    return valor or None


class CategoriaCreate(SQLModel):
    nombre: str = Field(min_length=2, max_length=100)
    descripcion: str | None = Field(default=None, max_length=500)

    @field_validator("nombre")
    @classmethod
    def _nombre_sin_espacios(cls, valor: str) -> str:
        valor = valor.strip()
        if len(valor) < 2:
            raise ValueError("El nombre debe tener entre 2 y 100 caracteres")
        return valor

    @field_validator("descripcion")
    @classmethod
    def _descripcion(cls, valor: str | None) -> str | None:
        return _limpiar_opcional(valor)


class CategoriaUpdate(SQLModel):
    """Actualización parcial: solo se modifican los campos enviados."""

    nombre: str | None = Field(default=None, min_length=2, max_length=100)
    descripcion: str | None = Field(default=None, max_length=500)

    @field_validator("nombre")
    @classmethod
    def _nombre_sin_espacios(cls, valor: str | None) -> str | None:
        if valor is None:
            return None
        valor = valor.strip()
        if len(valor) < 2:
            raise ValueError("El nombre debe tener entre 2 y 100 caracteres")
        return valor

    @field_validator("descripcion")
    @classmethod
    def _descripcion(cls, valor: str | None) -> str | None:
        return _limpiar_opcional(valor)


class CategoriaRead(SQLModel):
    id: int
    nombre: str
    descripcion: str | None
    activo: bool
