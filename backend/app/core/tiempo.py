"""Fechas siempre en UTC con zona horaria explícita."""

from datetime import datetime, timezone
from typing import Annotated

from pydantic import AfterValidator


def ahora_utc() -> datetime:
    return datetime.now(timezone.utc)


def _asegurar_utc(valor: datetime) -> datetime:
    # SQLite devuelve fechas sin zona horaria aunque se guarden en UTC; se marca como UTC
    # para que el JSON salga con «+00:00» y el navegador la convierta bien a hora local.
    return valor.replace(tzinfo=timezone.utc) if valor.tzinfo is None else valor.astimezone(timezone.utc)


UtcDatetime = Annotated[datetime, AfterValidator(_asegurar_utc)]
