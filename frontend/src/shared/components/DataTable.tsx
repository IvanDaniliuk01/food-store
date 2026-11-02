import {
  flexRender,
  getCoreRowModel,
  getPaginationRowModel,
  getSortedRowModel,
  useReactTable,
  type ColumnDef,
  type PaginationState,
  type SortingState,
} from '@tanstack/react-table'
import { useState } from 'react'
import { Paginacion } from './Paginacion'

interface PaginacionServidor {
  pagina: number
  totalPaginas: number
  total: number
  onCambiar: (pagina: number) => void
}

interface DataTableProps<T> {
  datos: T[]
  columnas: ColumnDef<T>[]
  /** Si se pasa, la paginación la hace el servidor (manualPagination); si no, el cliente. */
  servidor?: PaginacionServidor
  tamanoPagina?: number
  idFila?: (fila: T) => string
}

/** Tabla genérica sobre TanStack Table: ordenamiento por columna y paginación de cliente o de servidor. */
export function DataTable<T>({ datos, columnas, servidor, tamanoPagina = 10, idFila }: DataTableProps<T>) {
  const [sorting, setSorting] = useState<SortingState>([])
  const [pagination, setPagination] = useState<PaginationState>({ pageIndex: 0, pageSize: tamanoPagina })

  const tabla = useReactTable({
    data: datos,
    columns: columnas,
    state: servidor ? { sorting } : { sorting, pagination },
    onSortingChange: setSorting,
    onPaginationChange: setPagination,
    getCoreRowModel: getCoreRowModel(),
    getSortedRowModel: getSortedRowModel(),
    getPaginationRowModel: servidor ? undefined : getPaginationRowModel(),
    manualPagination: Boolean(servidor),
    autoResetPageIndex: false,
    getRowId: idFila,
  })

  const paginaCliente = tabla.getState().pagination.pageIndex + 1
  const totalPaginasCliente = Math.max(1, tabla.getPageCount())
  // Si una baja dejó vacía la última página, vuelve a la anterior.
  if (!servidor && paginaCliente > totalPaginasCliente) {
    queueMicrotask(() => tabla.setPageIndex(totalPaginasCliente - 1))
  }

  return (
    <div className="space-y-3">
      <div className="overflow-x-auto rounded-xl bg-white shadow-sm ring-1 ring-stone-200">
        <table className="min-w-full divide-y divide-stone-200 text-sm">
          <thead className="bg-stone-50">
            {tabla.getHeaderGroups().map((grupo) => (
              <tr key={grupo.id}>
                {grupo.headers.map((header) => {
                  const ordenable = header.column.getCanSort()
                  const orden = header.column.getIsSorted()
                  return (
                    <th
                      key={header.id}
                      scope="col"
                      className="px-4 py-3 text-left text-xs font-semibold tracking-wide whitespace-nowrap text-stone-600 uppercase"
                      aria-sort={orden === 'asc' ? 'ascending' : orden === 'desc' ? 'descending' : undefined}
                    >
                      {header.isPlaceholder ? null : ordenable ? (
                        <button
                          type="button"
                          className="inline-flex items-center gap-1 uppercase hover:text-stone-900"
                          onClick={header.column.getToggleSortingHandler()}
                        >
                          {flexRender(header.column.columnDef.header, header.getContext())}
                          <span aria-hidden>{orden === 'asc' ? '▲' : orden === 'desc' ? '▼' : '↕'}</span>
                        </button>
                      ) : (
                        flexRender(header.column.columnDef.header, header.getContext())
                      )}
                    </th>
                  )
                })}
              </tr>
            ))}
          </thead>
          <tbody className="divide-y divide-stone-100">
            {tabla.getRowModel().rows.map((fila) => (
              <tr key={fila.id} className="hover:bg-stone-50">
                {fila.getVisibleCells().map((celda) => (
                  <td key={celda.id} className="px-4 py-3 align-middle text-stone-800">
                    {flexRender(celda.column.columnDef.cell, celda.getContext())}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {servidor ? (
        <Paginacion pagina={servidor.pagina} totalPaginas={servidor.totalPaginas} total={servidor.total} onCambiar={servidor.onCambiar} />
      ) : (
        <Paginacion
          pagina={paginaCliente}
          totalPaginas={totalPaginasCliente}
          total={datos.length}
          onCambiar={(p) => tabla.setPageIndex(p - 1)}
        />
      )}
    </div>
  )
}
