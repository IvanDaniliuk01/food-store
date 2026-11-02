import type { ColumnDef } from '@tanstack/react-table'
import { useMemo, useState } from 'react'
import { handleApiError } from '../../../shared/api/handleApiError'
import { Aviso, ConfirmDialog, DataTable, EstadoError, EstadoVacio, SkeletonFilas } from '../../../shared/components'
import { Button, Input, Modal } from '../../../shared/ui'
import { formatearPrecio } from '../../../shared/utils/formato'
import { useCategorias } from '../../categorias/hooks/useCategorias'
import { ProductoForm } from '../components/ProductoForm'
import { ProductoImagen } from '../components/ProductoImagen'
import { StockForm } from '../components/StockForm'
import {
  useActualizarProducto,
  useActualizarStock,
  useCrearProducto,
  useEliminarProducto,
  useProductos,
} from '../hooks/useProductos'
import type { Producto } from '../types/producto'

type Dialogo = { tipo: 'crear' } | { tipo: 'editar'; producto: Producto } | { tipo: 'stock'; producto: Producto } | null

// El panel pide hasta 100 productos y pagina del lado del cliente.
const FILTROS_PANEL = { skip: 0, limit: 100 }

export function AdminProductosPage() {
  const { data, isPending, isError, error, refetch } = useProductos(FILTROS_PANEL)
  const categorias = useCategorias()
  const crear = useCrearProducto()
  const actualizar = useActualizarProducto()
  const stock = useActualizarStock()
  const eliminar = useEliminarProducto()

  const [dialogo, setDialogo] = useState<Dialogo>(null)
  const [aEliminar, setAEliminar] = useState<Producto | null>(null)
  const [filtro, setFiltro] = useState('')
  const [exito, setExito] = useState<string | null>(null)

  const abrir = (d: Dialogo) => {
    crear.reset()
    actualizar.reset()
    stock.reset()
    setExito(null)
    setDialogo(d)
  }

  const columnas = useMemo<ColumnDef<Producto>[]>(
    () => [
      {
        id: 'imagen',
        header: '',
        enableSorting: false,
        cell: ({ row }) => (
          <ProductoImagen nombre={row.original.nombre} url={row.original.imagen_url} className="size-10 rounded-md text-base" />
        ),
      },
      { accessorKey: 'nombre', header: 'Nombre', cell: ({ row }) => <span className="font-medium">{row.original.nombre}</span> },
      {
        id: 'categoria',
        header: 'Categoría',
        accessorFn: (p) => p.categoria.nombre,
        cell: ({ row }) => (
          <span className={row.original.categoria.activo ? '' : 'text-stone-400 line-through'} title={row.original.categoria.activo ? undefined : 'Categoría dada de baja'}>
            {row.original.categoria.nombre}
          </span>
        ),
      },
      { accessorKey: 'precio_base', header: 'Precio', cell: ({ row }) => formatearPrecio(row.original.precio_base) },
      {
        accessorKey: 'stock',
        header: 'Stock',
        cell: ({ row }) => (
          <span className={row.original.stock === 0 ? 'font-semibold text-red-600' : ''}>{row.original.stock}</span>
        ),
      },
      {
        accessorKey: 'disponible',
        header: 'Disponible',
        cell: ({ row }) =>
          row.original.disponible ? (
            <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-xs font-medium text-emerald-800">Sí</span>
          ) : (
            <span className="rounded-full bg-stone-200 px-2 py-0.5 text-xs font-medium text-stone-700">No</span>
          ),
      },
      {
        id: 'acciones',
        header: 'Acciones',
        enableSorting: false,
        cell: ({ row }) => (
          <div className="flex flex-wrap gap-1.5">
            <Button tamano="sm" variante="secundario" onClick={() => abrir({ tipo: 'stock', producto: row.original })}>
              Stock
            </Button>
            <Button tamano="sm" variante="secundario" onClick={() => abrir({ tipo: 'editar', producto: row.original })}>
              Editar
            </Button>
            <Button
              tamano="sm"
              variante="fantasma"
              className="text-red-700 hover:bg-red-50"
              onClick={() => {
                eliminar.reset()
                setAEliminar(row.original)
              }}
            >
              Eliminar
            </Button>
          </div>
        ),
      },
    ],
    // Las columnas no dependen de datos: sus acciones solo abren diálogos.
    [],
  )

  const productos = (data?.items ?? []).filter((p) => p.nombre.toLowerCase().includes(filtro.trim().toLowerCase()))

  return (
    <section className="space-y-4">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 className="text-xl font-semibold text-stone-900">Productos</h2>
          <p className="text-sm text-stone-500">{data ? `${data.total} productos activos` : 'Cargando…'}</p>
        </div>
        <div className="flex flex-wrap items-end gap-2">
          <div className="w-56">
            <Input label="Filtrar por nombre" type="search" value={filtro} onChange={(e) => setFiltro(e.target.value)} />
          </div>
          <Button onClick={() => abrir({ tipo: 'crear' })}>+ Nuevo producto</Button>
        </div>
      </div>

      {exito && <Aviso tipo="exito">{exito}</Aviso>}

      {isPending ? (
        <SkeletonFilas filas={6} />
      ) : isError ? (
        <EstadoError mensaje={handleApiError(error)} onReintentar={() => void refetch()} />
      ) : productos.length === 0 ? (
        <EstadoVacio
          titulo={filtro ? 'Ningún producto coincide' : 'No hay productos'}
          mensaje={filtro ? undefined : 'Creá el primero con «Nuevo producto».'}
        />
      ) : (
        <DataTable datos={productos} columnas={columnas} idFila={(p) => String(p.id)} />
      )}

      <Modal
        abierto={dialogo?.tipo === 'crear' || dialogo?.tipo === 'editar'}
        titulo={dialogo?.tipo === 'editar' ? 'Editar producto' : 'Nuevo producto'}
        onCerrar={() => setDialogo(null)}
      >
        {(dialogo?.tipo === 'crear' || dialogo?.tipo === 'editar') && (
          <ProductoForm
            key={dialogo.tipo === 'editar' ? dialogo.producto.id : 'nuevo'}
            producto={dialogo.tipo === 'editar' ? dialogo.producto : null}
            categorias={categorias.data ?? []}
            error={dialogo.tipo === 'editar' ? actualizar.error : crear.error}
            onCancelar={() => setDialogo(null)}
            onGuardar={async (datos) => {
              if (dialogo.tipo === 'editar') {
                await actualizar.mutateAsync({ id: dialogo.producto.id, datos })
                setExito(`Se guardaron los cambios de «${datos.nombre}».`)
              } else {
                await crear.mutateAsync(datos)
                setExito(`Se creó «${datos.nombre}».`)
              }
              setDialogo(null)
            }}
          />
        )}
      </Modal>

      <Modal abierto={dialogo?.tipo === 'stock'} titulo="Stock y disponibilidad" onCerrar={() => setDialogo(null)} ancho="md">
        {dialogo?.tipo === 'stock' && (
          <StockForm
            key={dialogo.producto.id}
            producto={dialogo.producto}
            error={stock.error}
            onCancelar={() => setDialogo(null)}
            onGuardar={async (datos) => {
              await stock.mutateAsync({ id: dialogo.producto.id, datos })
              setExito(`Stock de «${dialogo.producto.nombre}» actualizado.`)
              setDialogo(null)
            }}
          />
        )}
      </Modal>

      <ConfirmDialog
        abierto={aEliminar !== null}
        titulo="Eliminar producto"
        textoConfirmar="Eliminar"
        cargando={eliminar.isPending}
        error={eliminar.isError ? handleApiError(eliminar.error) : null}
        onCancelar={() => setAEliminar(null)}
        onConfirmar={() => {
          if (!aEliminar) return
          eliminar.mutate(aEliminar.id, {
            onSuccess: () => {
              setExito(`Se eliminó «${aEliminar.nombre}».`)
              setAEliminar(null)
            },
          })
        }}
      >
        ¿Eliminar <strong>{aEliminar?.nombre}</strong>? Deja de verse en el catálogo y no se puede vender. Los pedidos que ya lo
        incluyen no cambian.
      </ConfirmDialog>
    </section>
  )
}
