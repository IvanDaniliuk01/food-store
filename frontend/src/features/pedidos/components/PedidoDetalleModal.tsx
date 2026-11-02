import { handleApiError } from '../../../shared/api/handleApiError'
import { EstadoError, SkeletonFilas } from '../../../shared/components'
import { BadgeEstado, Modal } from '../../../shared/ui'
import { formatearFecha, formatearPrecio } from '../../../shared/utils/formato'
import { usePedido } from '../hooks/usePedidos'
import { FORMAS_PAGO } from '../types/pedido'

interface PedidoDetalleModalProps {
  pedidoId: number | null
  onCerrar: () => void
  mostrarCliente?: boolean
}

/** Detalle de un pedido con sus líneas (GET /pedidos/{id}); lo usan el cliente y el admin. */
export function PedidoDetalleModal({ pedidoId, onCerrar, mostrarCliente = false }: PedidoDetalleModalProps) {
  const { data: pedido, isPending, isError, error } = usePedido(pedidoId)

  return (
    <Modal abierto={pedidoId !== null} titulo={`Pedido #${pedidoId ?? ''}`} onCerrar={onCerrar} ancho="xl">
      {isPending ? (
        <SkeletonFilas filas={4} />
      ) : isError ? (
        <EstadoError mensaje={handleApiError(error)} />
      ) : (
        <div className="space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <BadgeEstado estado={pedido.estado} />
            <p className="text-sm text-stone-500">
              Creado {formatearFecha(pedido.created_at)}
              {pedido.updated_at !== pedido.created_at && ` · Actualizado ${formatearFecha(pedido.updated_at)}`}
            </p>
          </div>
          <dl className="grid gap-3 text-sm sm:grid-cols-2">
            {mostrarCliente && (
              <div>
                <dt className="text-stone-500">Cliente</dt>
                <dd className="font-medium">{pedido.usuario_username ?? `Usuario #${pedido.usuario_id}`}</dd>
              </div>
            )}
            <div>
              <dt className="text-stone-500">Forma de pago</dt>
              <dd className="font-medium">{FORMAS_PAGO.find((f) => f.valor === pedido.forma_pago)?.texto}</dd>
            </div>
            <div className="sm:col-span-2">
              <dt className="text-stone-500">Dirección de entrega</dt>
              <dd className="font-medium">{pedido.direccion_entrega}</dd>
            </div>
            {pedido.notas && (
              <div className="sm:col-span-2">
                <dt className="text-stone-500">Notas</dt>
                <dd>{pedido.notas}</dd>
              </div>
            )}
          </dl>
          <div className="overflow-x-auto rounded-lg ring-1 ring-stone-200">
            <table className="min-w-full text-sm">
              <thead className="bg-stone-50 text-left text-xs text-stone-600 uppercase">
                <tr>
                  <th className="px-3 py-2">Producto</th>
                  <th className="px-3 py-2 text-right">Precio</th>
                  <th className="px-3 py-2 text-right">Cant.</th>
                  <th className="px-3 py-2 text-right">Subtotal</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-stone-100">
                {pedido.items.map((linea) => (
                  <tr key={linea.producto_id}>
                    <td className="px-3 py-2">{linea.nombre_producto}</td>
                    <td className="px-3 py-2 text-right">{formatearPrecio(linea.precio_unitario)}</td>
                    <td className="px-3 py-2 text-right">{linea.cantidad}</td>
                    <td className="px-3 py-2 text-right">{formatearPrecio(linea.subtotal)}</td>
                  </tr>
                ))}
              </tbody>
              <tfoot>
                <tr className="border-t border-stone-200 font-bold">
                  <td className="px-3 py-2" colSpan={3}>
                    Total
                  </td>
                  <td className="px-3 py-2 text-right">{formatearPrecio(pedido.total)}</td>
                </tr>
              </tfoot>
            </table>
          </div>
          <p className="text-xs text-stone-500">Los precios quedan fijos desde la creación del pedido.</p>
        </div>
      )}
    </Modal>
  )
}
