import { axiosInstance } from '../../../shared/api/axiosInstance'
import type { Credenciales, MensajeRespuesta, UserCreate, UserPublic } from '../types/auth'

/** Login con formulario OAuth2: el backend responde con la cookie HttpOnly, no con el token. */
export async function login({ username, password }: Credenciales): Promise<MensajeRespuesta> {
  const form = new URLSearchParams({ username, password })
  const { data } = await axiosInstance.post<MensajeRespuesta>('/auth/token', form)
  return data
}

export async function logout(): Promise<void> {
  await axiosInstance.post('/auth/logout')
}

export async function obtenerPerfil(): Promise<UserPublic> {
  const { data } = await axiosInstance.get<UserPublic>('/auth/me')
  return data
}

export async function registrar(datos: UserCreate): Promise<UserPublic> {
  const { data } = await axiosInstance.post<UserPublic>('/auth/register', datos)
  return data
}
