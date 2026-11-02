import { handleApiError } from '../../../shared/api/handleApiError'
import { EstadoError, Skeleton } from '../../../shared/components'
import { Button } from '../../../shared/ui'
import { formatearPrecio } from '../../../shared/utils/formato'
import { ResumenCard } from '../components/ResumenCard'
import { useResumenPedidos } from '../hooks/usePedidos'

export function AdminResumenPage() {
  const { data, isPending, isError, error, refetch, isFetching } = useResumenPedidos()

  return (
    <section className="space-y-4">
      <div className="flex items-center justify-between">
        <h2 className="text-xl font-semibold text-stone-900">Resumen del negocio</h2>
        <Button variante="secundario" tamano="sm" onClick={() => void refetch()} cargando={isFetching && !isPending}>
          Actualizar
        </Button>
      </div>
      {isPending ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 6 }, (_, i) => (
            <Skeleton key={i} className="h-24" />
          ))}
        </div>
      ) : isError ? (
        <EstadoError mensaje={handleApiError(error)} onReintentar={() => void refetch()} />
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <ResumenCard titulo="Pedidos de hoy" valor={String(data.pedidos_hoy)} icono="📅" acento="bg-marca-100" />
          <ResumenCard
            titulo="Ingresos (entregados)"
            valor={formatearPrecio(data.ingresos_entregados)}
            icono="💰"
            acento="bg-emerald-100"
            detalle="Suma del total de los pedidos entregados"
          />
          <ResumenCard titulo="Pendientes" valor={String(data.pendientes)} icono="⏳" acento="bg-amber-100" />
          <ResumenCard titulo="En preparación" valor={String(data.en_preparacion)} icono="👨‍🍳" acento="bg-sky-100" />
          <ResumenCard titulo="Entregados" valor={String(data.entregados)} icono="✅" acento="bg-emerald-100" />
          <ResumenCard titulo="Cancelados" valor={String(data.cancelados)} icono="✖️" acento="bg-stone-200" />
        </div>
      )}
    </section>
  )
}
