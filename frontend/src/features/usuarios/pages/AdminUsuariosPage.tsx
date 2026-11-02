import type { ColumnDef } from '@tanstack/react-table'
import { useMemo, useState } from 'react'
import { handleApiError } from '../../../shared/api/handleApiError'
import { Aviso, DataTable, EstadoError, EstadoVacio, SkeletonFilas } from '../../../shared/components'
import { Button } from '../../../shared/ui'
import { formatearFecha } from '../../../shared/utils/formato'
import { useAuthStore } from '../../../store/authStore'
import { useActivarUsuario, useDesactivarUsuario, useUsuarios } from '../hooks/useUsuarios'
import type { UserPublic } from '../types/usuario'

export function AdminUsuariosPage() {
  const yo = useAuthStore((s) => s.usuario)
  const { data, isPending, isError, error, refetch } = useUsuarios()
  const activar = useActivarUsuario()
  const desactivar = useDesactivarUsuario()
  const [mensaje, setMensaje] = useState<{ tipo: 'exito' | 'error'; texto: string } | null>(null)

  const columnas = useMemo<ColumnDef<UserPublic>[]>(
    () => [
      { accessorKey: 'username', header: 'Usuario', cell: ({ row }) => <span className="font-medium">{row.original.username}</span> },
      { accessorKey: 'full_name', header: 'Nombre' },
      { accessorKey: 'email', header: 'Email' },
      {
        accessorKey: 'role',
        header: 'Rol',
        cell: ({ row }) =>
          row.original.role === 'admin' ? (
            <span className="rounded-full bg-violet-100 px-2 py-0.5 text-xs font-semibold text-violet-800">Admin</span>
          ) : (
            <span className="rounded-full bg-stone-100 px-2 py-0.5 text-xs font-semibold text-stone-700">Cliente</span>
          ),
      },
      {
        accessorKey: 'disabled',
        header: 'Estado',
        cell: ({ row }) =>
          row.original.disabled ? (
            <span className="rounded-full bg-red-100 px-2 py-0.5 text-xs font-semibold text-red-800">Desactivado</span>
          ) : (
            <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-xs font-semibold text-emerald-800">Activo</span>
          ),
      },
      { accessorKey: 'created_at', header: 'Alta', cell: ({ row }) => formatearFecha(row.original.created_at) },
      {
        id: 'acciones',
        header: 'Acciones',
        enableSorting: false,
        cell: ({ row }) => {
          const u = row.original
          const enCurso = (activar.isPending && activar.variables === u.id) || (desactivar.isPending && desactivar.variables === u.id)
          if (u.disabled) {
            return (
              <Button
                tamano="sm"
                variante="secundario"
                cargando={enCurso}
                onClick={() =>
                  activar.mutate(u.id, {
                    onSuccess: () => setMensaje({ tipo: 'exito', texto: `Se activó a ${u.username}.` }),
                    onError: (e) => setMensaje({ tipo: 'error', texto: handleApiError(e) }),
                  })
                }
              >
                Activar
              </Button>
            )
          }
          // El admin no puede desactivarse a sí mismo: el botón no se muestra en su fila.
          if (u.id === yo?.id) return <span className="text-xs text-stone-400">Tu cuenta</span>
          return (
            <Button
              tamano="sm"
              variante="fantasma"
              className="text-red-700 hover:bg-red-50"
              cargando={enCurso}
              onClick={() =>
                desactivar.mutate(u.id, {
                  onSuccess: () => setMensaje({ tipo: 'exito', texto: `Se desactivó a ${u.username}.` }),
                  onError: (e) => setMensaje({ tipo: 'error', texto: handleApiError(e) }),
                })
              }
            >
              Desactivar
            </Button>
          )
        },
      },
    ],
    [activar, desactivar, yo?.id],
  )

  return (
    <section className="space-y-4">
      <div>
        <h2 className="text-xl font-semibold text-stone-900">Usuarios</h2>
        <p className="text-sm text-stone-500">Un usuario desactivado no puede iniciar sesión ni operar.</p>
      </div>
      {mensaje && <Aviso tipo={mensaje.tipo}>{mensaje.texto}</Aviso>}
      {isPending ? (
        <SkeletonFilas filas={4} />
      ) : isError ? (
        <EstadoError mensaje={handleApiError(error)} onReintentar={() => void refetch()} />
      ) : data.length === 0 ? (
        <EstadoVacio titulo="No hay usuarios" />
      ) : (
        <DataTable datos={data} columnas={columnas} idFila={(u) => String(u.id)} />
      )}
    </section>
  )
}
