import type { ColumnDef } from '@tanstack/react-table'
import { useMemo, useState } from 'react'
import { handleApiError } from '../../../shared/api/handleApiError'
import { Aviso, ConfirmDialog, DataTable, EstadoError, EstadoVacio, SkeletonFilas } from '../../../shared/components'
import { BadgeEstado, Button, Select } from '../../../shared/ui'
import { textoEstado } from '../../../shared/ui/BadgeEstado'
import { formatearFecha, formatearPrecio } from '../../../shared/utils/formato'
import { AccionesPedido } from '../components/AccionesPedido'
import { PedidoDetalleModal } from '../components/PedidoDetalleModal'
import { useCambiarEstadoPedido, usePedidos } from '../hooks/usePedidos'
import { ESTADOS_PEDIDO, FORMAS_PAGO, type EstadoPedido, type Pedido } from '../types/pedido'

const POR_PAGINA = 10

export function AdminPedidosPage() {
  const [pagina, setPagina] = useState(1)
  const [estado, setEstado] = useState<EstadoPedido | ''>('')
  const [detalle, setDetalle] = useState<number | null>(null)
  const [aCancelar, setACancelar] = useState<Pedido | null>(null)
  const [mensaje, setMensaje] = useState<{ tipo: 'exito' | 'error'; texto: string } | null>(null)

  // Paginación en el servidor: los pedidos crecen sin techo.
  const { data, isPending, isError, error, refetch, isFetching } = usePedidos({
    skip: (pagina - 1) * POR_PAGINA,
    limit: POR_PAGINA,
    ...(estado && { estado }),
  })
  const cambiarEstado = useCambiarEstadoPedido()

  const columnas = useMemo<ColumnDef<Pedido>[]>(
    () => [
      { accessorKey: 'id', header: 'N.º', cell: ({ row }) => <span className="font-semibold">#{row.original.id}</span> },
      { id: 'cliente', header: 'Cliente', accessorFn: (p) => p.usuario_username ?? `#${p.usuario_id}` },
      { accessorKey: 'created_at', header: 'Fecha', cell: ({ row }) => formatearFecha(row.original.created_at) },
      {
        id: 'productos',
        header: 'Productos',
        enableSorting: false,
        cell: ({ row }) => (
          <span className="text-stone-600">{row.original.items.reduce((s, i) => s + i.cantidad, 0)} u.</span>
        ),
      },
      { accessorKey: 'total', header: 'Total', cell: ({ row }) => <span className="font-medium">{formatearPrecio(row.original.total)}</span> },
      {
        accessorKey: 'forma_pago',
        header: 'Pago',
        cell: ({ row }) => FORMAS_PAGO.find((f) => f.valor === row.original.forma_pago)?.texto,
      },
      { accessorKey: 'estado', header: 'Estado', cell: ({ row }) => <BadgeEstado estado={row.original.estado} /> },
      {
        id: 'acciones',
        header: 'Acciones',
        enableSorting: false,
        cell: ({ row }) => {
          const pedido = row.original
          return (
            <div className="flex flex-wrap items-center gap-1.5">
              <Button tamano="sm" variante="secundario" onClick={() => setDetalle(pedido.id)}>
                Ver
              </Button>
              <AccionesPedido
                pedido={pedido}
                cargando={cambiarEstado.isPending && cambiarEstado.variables?.id === pedido.id}
                onCancelar={() => {
                  cambiarEstado.reset()
                  setACancelar(pedido)
                }}
                onAvanzar={(nuevo) =>
                  cambiarEstado.mutate(
                    { id: pedido.id, estado: nuevo },
                    {
                      onSuccess: () => setMensaje({ tipo: 'exito', texto: `Pedido #${pedido.id}: ${textoEstado(nuevo)}.` }),
                      onError: (e) => setMensaje({ tipo: 'error', texto: handleApiError(e) }),
                    },
                  )
                }
              />
            </div>
          )
        },
      },
    ],
    [cambiarEstado],
  )

  const totalPaginas = data ? Math.max(1, Math.ceil(data.total / POR_PAGINA)) : 1

  return (
    <section className="space-y-4">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 className="text-xl font-semibold text-stone-900">Pedidos</h2>
          <p className="text-sm text-stone-500">{data ? `${data.total} pedidos` : 'Cargando…'}</p>
        </div>
        <div className="w-52">
          <Select
            label="Filtrar por estado"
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

      {mensaje && <Aviso tipo={mensaje.tipo}>{mensaje.texto}</Aviso>}

      {isPending ? (
        <SkeletonFilas filas={6} />
      ) : isError ? (
        <EstadoError mensaje={handleApiError(error)} onReintentar={() => void refetch()} />
      ) : data.items.length === 0 ? (
        <EstadoVacio icono="🧾" titulo={estado ? 'No hay pedidos en este estado' : 'Todavía no hay pedidos'} />
      ) : (
        <div className={isFetching ? 'opacity-70 transition-opacity' : ''}>
          <DataTable
            datos={data.items}
            columnas={columnas}
            idFila={(p) => String(p.id)}
            servidor={{ pagina, totalPaginas, total: data.total, onCambiar: setPagina }}
          />
        </div>
      )}

      <PedidoDetalleModal pedidoId={detalle} onCerrar={() => setDetalle(null)} mostrarCliente />

      <ConfirmDialog
        abierto={aCancelar !== null}
        titulo={`Cancelar pedido #${aCancelar?.id ?? ''}`}
        textoConfirmar="Cancelar pedido"
        cargando={cambiarEstado.isPending}
        error={cambiarEstado.isError ? handleApiError(cambiarEstado.error) : null}
        onCancelar={() => setACancelar(null)}
        onConfirmar={() => {
          if (!aCancelar) return
          cambiarEstado.mutate(
            { id: aCancelar.id, estado: 'CANCELADO' },
            {
              onSuccess: () => {
                setMensaje({ tipo: 'exito', texto: `Pedido #${aCancelar.id} cancelado; el stock se restituyó.` })
                setACancelar(null)
              },
            },
          )
        }}
      >
        Al cancelar el pedido de <strong>{aCancelar?.usuario_username}</strong> se restituye el stock de sus{' '}
        {aCancelar?.items.length} producto{aCancelar?.items.length === 1 ? '' : 's'}. No se puede deshacer.
      </ConfirmDialog>
    </section>
  )
}
