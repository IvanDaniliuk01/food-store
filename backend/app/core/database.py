"""Motor de base de datos, creación de tablas y fábrica de sesiones."""

from sqlalchemy import event
from sqlmodel import Session, SQLModel, create_engine

from app.core.config import settings

_es_sqlite = settings.DATABASE_URL.startswith("sqlite")

engine = create_engine(
    settings.DATABASE_URL,
    # SQLite: la sesión puede usarse desde el hilo del endpoint distinto al que la creó.
    connect_args={"check_same_thread": False} if _es_sqlite else {},
    pool_pre_ping=not _es_sqlite,
)

if _es_sqlite:

    @event.listens_for(engine, "connect")
    def _activar_claves_foraneas(dbapi_connection, _record) -> None:  # type: ignore[no-untyped-def]
        cursor = dbapi_connection.cursor()
        cursor.execute("PRAGMA foreign_keys=ON")
        cursor.close()


def create_all_tables() -> None:
    """Crea las tablas de todos los modelos registrados (idempotente)."""
    # Importar los modelos registra sus tablas en SQLModel.metadata.
    from app.modules.categorias import models as _categorias  # noqa: F401
    from app.modules.pedidos import models as _pedidos  # noqa: F401
    from app.modules.productos import models as _productos  # noqa: F401
    from app.modules.usuarios import models as _usuarios  # noqa: F401

    SQLModel.metadata.create_all(engine)


def session_factory() -> Session:
    """Devuelve una sesión nueva; quien la abre es responsable de cerrarla."""
    return Session(engine, expire_on_commit=False)
