"""Gestión de usuarios por el administrador: listar, activar y desactivar."""

from app.modules.usuarios.schemas import UserPublic
from app.modules.usuarios.unit_of_work import UsuarioUnitOfWork


class UsuarioNoEncontrado(Exception):
    def __init__(self, usuario_id: int) -> None:
        super().__init__(f"Usuario {usuario_id} no encontrado")


class AutoDesactivacion(Exception):
    def __init__(self) -> None:
        super().__init__("No podés desactivar tu propia cuenta")


class UsuarioService:
    def __init__(self, uow: UsuarioUnitOfWork) -> None:
        self.uow = uow

    def listar(self) -> list[UserPublic]:
        with self.uow as uow:
            return [UserPublic.model_validate(u) for u in uow.usuarios.list_all()]

    def activar(self, usuario_id: int) -> UserPublic:
        """Idempotente: responde el usuario aunque ya estuviera activo."""
        return self._cambiar_disabled(usuario_id, disabled=False, solicitante_id=None)

    def desactivar(self, usuario_id: int, solicitante_id: int) -> UserPublic:
        """Idempotente; el admin no puede desactivarse a sí mismo."""
        return self._cambiar_disabled(usuario_id, disabled=True, solicitante_id=solicitante_id)

    def _cambiar_disabled(self, usuario_id: int, disabled: bool, solicitante_id: int | None) -> UserPublic:
        with self.uow as uow:
            usuario = uow.usuarios.get_by_id(usuario_id)
            if usuario is None:
                raise UsuarioNoEncontrado(usuario_id)
            if disabled and usuario.id == solicitante_id:
                raise AutoDesactivacion()
            usuario.disabled = disabled
            uow.flush()
            return UserPublic.model_validate(usuario)
