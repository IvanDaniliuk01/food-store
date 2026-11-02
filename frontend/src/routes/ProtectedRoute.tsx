import { Navigate, Outlet, useLocation } from 'react-router-dom'
import type { Rol } from '../features/auth/types/auth'
import { useAuthStore } from '../store/authStore'

interface ProtectedRouteProps {
  /** Roles permitidos; sin valor, alcanza con tener sesión. */
  roles?: Rol[]
}

/**
 * Sin sesión redirige a /login (recordando a dónde quería ir); sin el rol, a /unauthorized.
 * Es solo experiencia de usuario: la protección real la hace el backend con require_role.
 */
export function ProtectedRoute({ roles }: ProtectedRouteProps) {
  const usuario = useAuthStore((s) => s.usuario)
  const cargando = useAuthStore((s) => s.cargando)
  const location = useLocation()

  if (cargando) {
    return (
      <div className="flex justify-center py-20" role="status" aria-label="Verificando sesión">
        <span className="size-8 animate-spin rounded-full border-4 border-marca-500 border-t-transparent" />
      </div>
    )
  }
  if (!usuario) {
    return <Navigate to="/login" replace state={{ desde: location.pathname + location.search }} />
  }
  if (roles && !roles.includes(usuario.role)) {
    return <Navigate to="/unauthorized" replace />
  }
  return <Outlet />
}
