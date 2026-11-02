import { Link } from 'react-router-dom'
import { EstadoVacio } from '../../../shared/components'

export function UnauthorizedPage() {
  return (
    <EstadoVacio
      icono="🔒"
      titulo="No tenés permiso para ver esta página"
      mensaje="Esta sección es solo para administradores."
      accion={
        <Link to="/" className="font-medium text-marca-700 hover:underline">
          Volver al inicio
        </Link>
      }
    />
  )
}
