import { useRef, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { handleApiError } from '../../../shared/api/handleApiError'
import { EstadoError, EstadoVacio, Paginacion } from '../../../shared/components'
import { Button, Input, Select } from '../../../shared/ui'
import { useCategorias } from '../../categorias/hooks/useCategorias'
import { ProductoCard, ProductoCardSkeleton } from '../components/ProductoCard'
import { useProductos } from '../hooks/useProductos'
import type { FiltrosProductos } from '../types/producto'

const POR_PAGINA = 12
const DEBOUNCE_MS = 300

export function CatalogoPage() {
  // Búsqueda, categoría y página viven en la URL: recargar o compartir conserva el estado.
  const [params, setParams] = useSearchParams()
  const busqueda = params.get('q') ?? ''
  const categoriaId = Number(params.get('categoria')) || undefined
  const pagina = Math.max(1, Number(params.get('page')) || 1)

  const [texto, setTexto] = useState(busqueda)
  const temporizador = useRef<number | undefined>(undefined)

  const actualizar = (cambios: Record<string, string | undefined>, reiniciarPagina = true) => {
    setParams(
      (prev) => {
        const siguiente = new URLSearchParams(prev)
        for (const [clave, valor] of Object.entries(cambios)) {
          if (valor) siguiente.set(clave, valor)
          else siguiente.delete(clave)
        }
        if (reiniciarPagina) siguiente.delete('page')
        return siguiente
      },
      { replace: true },
    )
  }

  const alEscribir = (valor: string) => {
    setTexto(valor)
    window.clearTimeout(temporizador.current)
    temporizador.current = window.setTimeout(() => actualizar({ q: valor.trim() || undefined }), DEBOUNCE_MS)
  }

  const filtros: FiltrosProductos = {
    skip: (pagina - 1) * POR_PAGINA,
    limit: POR_PAGINA,
    ...(busqueda && { search: busqueda }),
    ...(categoriaId && { categoria_id: categoriaId }),
  }
  const { data, isPending, isError, error, refetch, isFetching } = useProductos(filtros)
  const categorias = useCategorias()

  const totalPaginas = data ? Math.max(1, Math.ceil(data.total / POR_PAGINA)) : 1
  const hayFiltros = Boolean(busqueda || categoriaId)

  const limpiar = () => {
    window.clearTimeout(temporizador.current)
    setTexto('')
    setParams({}, { replace: true })
  }

  return (
    <div className="space-y-6">
      <section className="rounded-2xl bg-gradient-to-r from-marca-600 to-amber-500 px-6 py-8 text-white">
        <h1 className="text-3xl font-bold">¿Qué vas a comer hoy?</h1>
        <p className="mt-1 text-white/90">Pizzas, empanadas, hamburguesas y más, directo a tu puerta.</p>
      </section>

      <div className="grid gap-3 sm:grid-cols-[1fr_220px_auto] sm:items-end">
        <Input
          label="Buscar"
          type="search"
          placeholder="Ej: pizza, empanada…"
          value={texto}
          onChange={(e) => alEscribir(e.target.value)}
        />
        <Select
          label="Categoría"
          value={categoriaId ?? ''}
          onChange={(e) => actualizar({ categoria: e.target.value || undefined })}
        >
          <option value="">Todas</option>
          {categorias.data?.map((c) => (
            <option key={c.id} value={c.id}>
              {c.nombre}
            </option>
          ))}
        </Select>
        {hayFiltros && (
          <Button variante="fantasma" onClick={limpiar}>
            Limpiar filtros
          </Button>
        )}
      </div>

      {isPending ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4" aria-busy="true" aria-label="Cargando productos">
          {Array.from({ length: 8 }, (_, i) => (
            <ProductoCardSkeleton key={i} />
          ))}
        </div>
      ) : isError ? (
        <EstadoError mensaje={handleApiError(error)} onReintentar={() => void refetch()} />
      ) : data.items.length === 0 ? (
        <EstadoVacio
          icono="🔍"
          titulo={hayFiltros ? 'No encontramos productos' : 'Todavía no hay productos'}
          mensaje={hayFiltros ? 'Probá con otra búsqueda o con otra categoría.' : 'Volvé más tarde.'}
          accion={hayFiltros ? <Button variante="secundario" onClick={limpiar}>Ver todo el catálogo</Button> : undefined}
        />
      ) : (
        <>
          <div className={`grid gap-4 transition-opacity sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 ${isFetching ? 'opacity-60' : ''}`}>
            {data.items.map((p) => (
              <ProductoCard key={p.id} producto={p} />
            ))}
          </div>
          <Paginacion
            pagina={pagina}
            totalPaginas={totalPaginas}
            total={data.total}
            onCambiar={(p) => {
              actualizar({ page: p > 1 ? String(p) : undefined }, false)
              window.scrollTo({ top: 0, behavior: 'smooth' })
            }}
          />
        </>
      )}
    </div>
  )
}
