import { useQuery } from '@tanstack/react-query'
import type { ColumnDef } from '@tanstack/react-table'
import { useMemo, useState } from 'react'
import { handleApiError } from '../../../shared/api/handleApiError'
import { Aviso, ConfirmDialog, DataTable, EstadoError, EstadoVacio, SkeletonFilas } from '../../../shared/components'
import { Button, Modal } from '../../../shared/ui'
import { listarProductos } from '../../productos/api/productos'
import { productosKeys } from '../../productos/hooks/useProductos'
import { CategoriaForm } from '../components/CategoriaForm'
import { useActualizarCategoria, useCategorias, useCrearCategoria, useEliminarCategoria } from '../hooks/useCategorias'
import type { Categoria } from '../types/categoria'

type Dialogo = { tipo: 'crear' } | { tipo: 'editar'; categoria: Categoria } | null

export function AdminCategoriasPage() {
  const { data, isPending, isError, error, refetch } = useCategorias()
  const crear = useCrearCategoria()
  const actualizar = useActualizarCategoria()
  const eliminar = useEliminarCategoria()

  const [dialogo, setDialogo] = useState<Dialogo>(null)
  const [aEliminar, setAEliminar] = useState<Categoria | null>(null)
  const [exito, setExito] = useState<string | null>(null)

  // Al confirmar una baja se avisa cuántos productos activos siguen visibles.
  const filtrosConteo = { skip: 0, limit: 1, categoria_id: aEliminar?.id ?? 0 }
  const productosDeLaCategoria = useQuery({
    queryKey: productosKeys.lista(filtrosConteo),
    queryFn: () => listarProductos(filtrosConteo),
    enabled: aEliminar !== null,
  })

  const abrir = (d: Dialogo) => {
    crear.reset()
    actualizar.reset()
    setExito(null)
    setDialogo(d)
  }

  const columnas = useMemo<ColumnDef<Categoria>[]>(
    () => [
      { accessorKey: 'id', header: 'N.º' },
      { accessorKey: 'nombre', header: 'Nombre', cell: ({ row }) => <span className="font-medium">{row.original.nombre}</span> },
      {
        accessorKey: 'descripcion',
        header: 'Descripción',
        enableSorting: false,
        cell: ({ row }) => <span className="text-stone-600">{row.original.descripcion ?? '—'}</span>,
      },
      {
        id: 'acciones',
        header: 'Acciones',
        enableSorting: false,
        cell: ({ row }) => (
          <div className="flex gap-1.5">
            <Button tamano="sm" variante="secundario" onClick={() => abrir({ tipo: 'editar', categoria: row.original })}>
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

  const cantidadActivos = productosDeLaCategoria.data?.total

  return (
    <section className="space-y-4">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 className="text-xl font-semibold text-stone-900">Categorías</h2>
          <p className="text-sm text-stone-500">{data ? `${data.length} categorías activas` : 'Cargando…'}</p>
        </div>
        <Button onClick={() => abrir({ tipo: 'crear' })}>+ Nueva categoría</Button>
      </div>

      {exito && <Aviso tipo="exito">{exito}</Aviso>}

      {isPending ? (
        <SkeletonFilas filas={5} />
      ) : isError ? (
        <EstadoError mensaje={handleApiError(error)} onReintentar={() => void refetch()} />
      ) : data.length === 0 ? (
        <EstadoVacio titulo="No hay categorías" mensaje="Creá la primera con «Nueva categoría»." />
      ) : (
        <DataTable datos={data} columnas={columnas} idFila={(c) => String(c.id)} />
      )}

      <Modal abierto={dialogo !== null} titulo={dialogo?.tipo === 'editar' ? 'Editar categoría' : 'Nueva categoría'} onCerrar={() => setDialogo(null)} ancho="md">
        {dialogo && (
          <CategoriaForm
            key={dialogo.tipo === 'editar' ? dialogo.categoria.id : 'nueva'}
            categoria={dialogo.tipo === 'editar' ? dialogo.categoria : null}
            error={dialogo.tipo === 'editar' ? actualizar.error : crear.error}
            onCancelar={() => setDialogo(null)}
            onGuardar={async (datos) => {
              if (dialogo.tipo === 'editar') {
                await actualizar.mutateAsync({ id: dialogo.categoria.id, datos })
                setExito(`Se guardaron los cambios de «${datos.nombre}».`)
              } else {
                await crear.mutateAsync(datos)
                setExito(`Se creó la categoría «${datos.nombre}».`)
              }
              setDialogo(null)
            }}
          />
        )}
      </Modal>

      <ConfirmDialog
        abierto={aEliminar !== null}
        titulo="Eliminar categoría"
        textoConfirmar="Eliminar"
        cargando={eliminar.isPending}
        error={eliminar.isError ? handleApiError(eliminar.error) : null}
        onCancelar={() => setAEliminar(null)}
        onConfirmar={() => {
          if (!aEliminar) return
          eliminar.mutate(aEliminar.id, {
            onSuccess: () => {
              setExito(`Se eliminó la categoría «${aEliminar.nombre}».`)
              setAEliminar(null)
            },
          })
        }}
      >
        <p>
          ¿Eliminar la categoría <strong>{aEliminar?.nombre}</strong>? Su nombre queda reservado.
        </p>
        {cantidadActivos !== undefined && cantidadActivos > 0 && (
          <div className="mt-3">
            <Aviso tipo="advertencia">
              Tiene {cantidadActivos} producto{cantidadActivos === 1 ? '' : 's'} activo{cantidadActivos === 1 ? '' : 's'} que
              seguirá{cantidadActivos === 1 ? '' : 'n'} visible{cantidadActivos === 1 ? '' : 's'} en el catálogo. Para retirarlos,
              dalos de baja desde Productos.
            </Aviso>
          </div>
        )}
      </ConfirmDialog>
    </section>
  )
}
