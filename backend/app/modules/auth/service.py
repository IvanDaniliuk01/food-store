"""Registro y login. Usa el modelo Usuario a través del Unit of Work de usuarios."""

from fastapi import HTTPException, status

from app.core.deps import CUENTA_DESACTIVADA
from app.core.security import create_access_token, hash_password, verify_password
from app.modules.usuarios.models import Usuario
from app.modules.usuarios.schemas import UserCreate, UserPublic
from app.modules.usuarios.unit_of_work import UsuarioUnitOfWork


class AuthService:
    """Como en el proyecto de seguridad de la materia, lanza HTTPException directamente."""

    def __init__(self, uow: UsuarioUnitOfWork) -> None:
        self.uow = uow

    def registrar(self, datos: UserCreate) -> UserPublic:
        with self.uow as uow:
            if uow.usuarios.get_by_username(datos.username) is not None:
                raise HTTPException(status.HTTP_409_CONFLICT, detail="El nombre de usuario ya está registrado")
            if uow.usuarios.get_by_email(datos.email) is not None:
                raise HTTPException(status.HTTP_409_CONFLICT, detail="El email ya está registrado")
            usuario = Usuario(
                username=datos.username,
                full_name=datos.full_name.strip(),
                email=datos.email.lower(),
                hashed_password=hash_password(datos.password),
                role="user",  # el registro público nunca crea administradores
            )
            uow.usuarios.add(usuario)
            return UserPublic.model_validate(usuario)

    def autenticar(self, username: str, password: str) -> str:
        """Devuelve el JWT si las credenciales son válidas y la cuenta está activa."""
        with self.uow as uow:
            usuario = uow.usuarios.get_by_username(username)
            if usuario is None or not verify_password(password, usuario.hashed_password):
                raise HTTPException(status.HTTP_401_UNAUTHORIZED, detail="Usuario o contraseña incorrectos")
            if usuario.disabled:
                raise HTTPException(status.HTTP_400_BAD_REQUEST, detail=CUENTA_DESACTIVADA)
            return create_access_token(usuario.username)
