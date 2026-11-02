import { Button } from '../../../shared/ui'
import { TRANSICIONES, type EstadoPedido, type Pedido } from '../types/pedido'

const TEXTO_ACCION: Record<EstadoPedido, string> = {
  PENDIENTE: '',
  EN_PREPARACION: 'Pasar a preparación',
  ENTREGADO: 'Marcar entregado',
  CANCELADO: 'Cancelar',
}

interface AccionesPedidoProps {
  pedido: Pedido
  onAvanzar: (estado: EstadoPedido) => void
  onCancelar: () => void
  cargando: boolean
}

/** Botones solo para las transiciones válidas desde el estado actual (RN-02). */
export function AccionesPedido({ pedido, onAvanzar, onCancelar, cargando }: AccionesPedidoProps) {
  const siguientes = TRANSICIONES[pedido.estado]
  if (siguientes.length === 0) return <span className="text-xs text-stone-400">Sin acciones</span>
  return (
    <div className="flex flex-wrap gap-1.5">
      {siguientes.map((estado) =>
        estado === 'CANCELADO' ? (
          <Button key={estado} tamano="sm" variante="fantasma" className="text-red-700 hover:bg-red-50" onClick={onCancelar} disabled={cargando}>
            {TEXTO_ACCION[estado]}
          </Button>
        ) : (
          <Button key={estado} tamano="sm" onClick={() => onAvanzar(estado)} cargando={cargando}>
            {TEXTO_ACCION[estado]}
          </Button>
        ),
      )}
    </div>
  )
}
