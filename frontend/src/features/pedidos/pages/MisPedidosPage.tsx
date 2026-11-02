import { useState } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { handleApiError } from '../../../shared/api/handleApiError'
import { Aviso, ConfirmDialog, EstadoError, EstadoVacio, Paginacion, SkeletonFilas } from '../../../shared/components'
import { BadgeEstado, Button, Card, Select } from '../../../shared/ui'
import { formatearFecha, formatearPrecio } from '../../../shared/utils/formato'
import { textoEstado } from '../../../shared/ui/BadgeEstado'
import { PedidoDetalleModal } from '../components/PedidoDetalleModal'
import { useCancelarPedido, usePedidos } from '../hooks/usePedidos'
import { ESTADOS_PEDIDO, type EstadoPedido, type Pedido } from '../types/pedido'

const POR_PAGINA = 10

export function MisPedidosPage() {
  const location = useLocation()
  const pedidoCreado = (location.state as { pedidoCreado?: number } | null)?.pedidoCreado

  const [pagina, setPagina] = useState(1)
  const [estado, setEstado] = useState<EstadoPedido | ''>('')
  const [detalle, setDetalle] = useState<number | null>(null)
  const [aCancelar, setACancelar] = useState<Pedido | null>(null)
  const [exito, setExito] = useState<string | null>(null)

  const { data, isPending, isError, error, refetch } = usePedidos({
    skip: (pagina - 1) * POR_PAGINA,
    limit: POR_PAGINA,
    propios: true,
    ...(estado && { estado }),
  })
  const cancelar = useCancelarPedido()
  const totalPaginas = data ? Math.max(1, Math.ceil(data.total / POR_PAGINA)) : 1

  return (
    <section className="space-y-4">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <h1 className="text-2xl font-bold text-stone-900">Mis pedidos</h1>
        <div className="w-52">
          <Select
            label="Estado"
            value={estado}
            onChange={(e) => {
              setEstado(e.target.value as EstadoPedido | '')
              setPagina(1)
            }}
          >
            <option value="">Todos</option>
            {ESTADOS_PEDIDO.map((e) => (
              <option key={e} value={e}>
                {textoEstado(e)}
              </option>
            ))}
          </Select>
        </div>
      </div>

      {pedidoCreado !== undefined && !exito && (
        <Aviso tipo="exito">¡Listo! Tu pedido #{pedidoCreado} quedó registrado y está pendiente de preparación.</Aviso>
      )}
      {exito && <Aviso tipo="exito">{exito}</Aviso>}

      {isPending ? (
        <SkeletonFilas filas={4} />
      ) : isError ? (
        <EstadoError mensaje={handleApiError(error)} onReintentar={() => void refetch()} />
      ) : data.items.length === 0 ? (
        <EstadoVacio
          icono="🧾"
          titulo={estado ? 'No tenés pedidos en este estado' : 'Todavía no hiciste pedidos'}
          accion={
            <Link to="/" className="font-medium text-marca-700 hover:underline">
              Ir al catálogo
            </Link>
          }
        />
      ) : (
        <>
          <ul className="space-y-3">
            {data.items.map((pedido) => (
              <li key={pedido.id}>
                <Card className="flex flex-wrap items-center justify-between gap-4 p-4" data-testid="pedido">
                  <div>
                    <div className="flex items-center gap-2">
                      <p className="font-semibold text-stone-900">Pedido #{pedido.id}</p>
                      <BadgeEstado estado={pedido.estado} />
                    </div>
                    <p className="mt-1 text-sm text-stone-500">
                      {formatearFecha(pedido.created_at)} · {pedido.items.length} producto{pedido.items.length === 1 ? '' : 's'}
                    </p>
                    <p className="text-sm text-stone-500">{pedido.items.map((i) => `${i.cantidad}× ${i.nombre_producto}`).join(', ')}</p>
                  </div>
                  <div className="flex items-center gap-3">
                    <p className="text-lg font-bold text-stone-900">{formatearPrecio(pedido.total)}</p>
                    <Button tamano="sm" variante="secundario" onClick={() => setDetalle(pedido.id)}>
                      Ver detalle
                    </Button>
                    {pedido.estado === 'PENDIENTE' && (
                      <Button
                        tamano="sm"
                        variante="fantasma"
                        className="text-red-700 hover:bg-red-50"
                        onClick={() => {
                          cancelar.reset()
                          setACancelar(pedido)
                        }}
                      >
                        Cancelar
                      </Button>
                    )}
                  </div>
                </Card>
              </li>
            ))}
          </ul>
          <Paginacion pagina={pagina} totalPaginas={totalPaginas} total={data.total} onCambiar={setPagina} />
        </>
      )}

      <PedidoDetalleModal pedidoId={detalle} onCerrar={() => setDetalle(null)} />

      <ConfirmDialog
        abierto={aCancelar !== null}
        titulo={`Cancelar pedido #${aCancelar?.id ?? ''}`}
        textoConfirmar="Sí, cancelar pedido"
        cargando={cancelar.isPending}
        error={cancelar.isError ? handleApiError(cancelar.error) : null}
        onCancelar={() => setACancelar(null)}
        onConfirmar={() => {
          if (!aCancelar) return
          cancelar.mutate(aCancelar.id, {
            onSuccess: () => {
              setExito(`Cancelaste el pedido #${aCancelar.id}.`)
              setACancelar(null)
            },
          })
        }}
      >
        ¿Seguro que querés cancelar el pedido? Esta acción no se puede deshacer.
      </ConfirmDialog>
    </section>
  )
}
