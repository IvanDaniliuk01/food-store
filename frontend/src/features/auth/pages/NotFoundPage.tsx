import { Link } from 'react-router-dom'
import { EstadoVacio } from '../../../shared/components'

export function NotFoundPage() {
  return (
    <EstadoVacio
      icono="🧭"
      titulo="Página no encontrada"
      mensaje="La dirección no existe."
      accion={
        <Link to="/" className="font-medium text-marca-700 hover:underline">
          Ir al catálogo
        </Link>
      }
    />
  )
}
