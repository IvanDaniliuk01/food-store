import { Button } from '../ui'

interface PaginacionProps {
  /** Página actual, empezando en 1. */
  pagina: number
  totalPaginas: number
  onCambiar: (pagina: number) => void
  total?: number
}

export function Paginacion({ pagina, totalPaginas, onCambiar, total }: PaginacionProps) {
  if (totalPaginas <= 1) {
    return total !== undefined ? <p className="text-sm text-stone-500">{total} resultado{total === 1 ? '' : 's'}</p> : null
  }
  return (
    <nav className="flex flex-wrap items-center justify-between gap-3" aria-label="Paginación">
      <p className="text-sm text-stone-500">
        Página {pagina} de {totalPaginas}
        {total !== undefined && ` · ${total} resultados`}
      </p>
      <div className="flex gap-2">
        <Button variante="secundario" tamano="sm" disabled={pagina <= 1} onClick={() => onCambiar(pagina - 1)}>
          ← Anterior
        </Button>
        <Button variante="secundario" tamano="sm" disabled={pagina >= totalPaginas} onClick={() => onCambiar(pagina + 1)}>
          Siguiente →
        </Button>
      </div>
    </nav>
  )
}
