import axios, { isAxiosError } from 'axios'

/** Cliente HTTP único. La sesión viaja en la cookie HttpOnly: el frontend nunca ve el token. */
export const axiosInstance = axios.create({
  baseURL: import.meta.env.VITE_API_URL,
  withCredentials: true,
})

export const CUENTA_DESACTIVADA = 'Cuenta de usuario desactivada'

// Endpoints donde un 401 es una respuesta esperada (credenciales malas o «no hay sesión todavía").
const RUTAS_SIN_INTERCEPCION = ['/auth/token', '/auth/me']

let alInvalidarSesion: () => void = () => {}

/** El authStore registra acá cómo limpiar la sesión (evita una importación circular). */
export function registrarInvalidacionDeSesion(callback: () => void): void {
  alInvalidarSesion = callback
}

axiosInstance.interceptors.response.use(
  (response) => response,
  (error: unknown) => {
    if (isAxiosError(error) && error.response) {
      const { status, data } = error.response
      const url = error.config?.url ?? ''
      const detail = (data as { detail?: unknown } | undefined)?.detail
      const sesionVencida = status === 401 && !RUTAS_SIN_INTERCEPCION.some((ruta) => url.endsWith(ruta))
      const cuentaDesactivada = status === 400 && detail === CUENTA_DESACTIVADA
      if (sesionVencida || cuentaDesactivada) {
        // Limpia el authStore; ProtectedRoute se encarga de llevar a /login.
        alInvalidarSesion()
      }
    }
    return Promise.reject(error)
  },
)
