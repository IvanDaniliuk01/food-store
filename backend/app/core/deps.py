"""Dependencias de sesión y rol para los routers."""

from collections.abc import Callable

from fastapi import Depends, HTTPException, Request, status
from sqlmodel import select

from app.core.database import session_factory
from app.core.security import decode_access_token
from app.modules.usuarios.models import Usuario

COOKIE_NAME = "access_token"
CUENTA_DESACTIVADA = "Cuenta de usuario desactivada"


def get_current_user(request: Request) -> Usuario:
    """Lee el JWT de la cookie HttpOnly, valida firma y vencimiento y carga el usuario."""
    no_autenticado = HTTPException(
        status_code=status.HTTP_401_UNAUTHORIZED,
        detail="No autenticado: iniciá sesión",
    )
    token = request.cookies.get(COOKIE_NAME)
    if not token:
        raise no_autenticado
    username = decode_access_token(token)
    if username is None:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Sesión inválida o vencida")
    with session_factory() as session:
        usuario = session.exec(select(Usuario).where(Usuario.username == username)).first()
    if usuario is None:
        raise no_autenticado
    return usuario


def get_current_active_user(usuario: Usuario = Depends(get_current_user)) -> Usuario:
    """Rechaza a los usuarios dados de baja (disabled = true) con 400."""
    if usuario.disabled:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=CUENTA_DESACTIVADA)
    return usuario


def require_role(roles: list[str]) -> Callable[[Usuario], Usuario]:
    """Fábrica de dependencias: 403 si el rol del usuario activo no está entre los permitidos."""

    def verificar_rol(usuario: Usuario = Depends(get_current_active_user)) -> Usuario:
        if usuario.role not in roles:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="No tenés permisos para realizar esta acción",
            )
        return usuario

    return verificar_rol
