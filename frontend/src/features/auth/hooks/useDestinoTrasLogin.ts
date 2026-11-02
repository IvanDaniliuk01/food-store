import { useLocation } from 'react-router-dom'

/** Ruta a la que volver después de iniciar sesión (la que pidió ProtectedRoute), si hay. */
export function useDestinoTrasLogin(): string | undefined {
  const location = useLocation()
  const estado = location.state as { desde?: unknown } | null
  return typeof estado?.desde === 'string' ? estado.desde : undefined
}
