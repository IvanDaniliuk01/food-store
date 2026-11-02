import type { ReactNode } from 'react'

interface EstadoVacioProps {
  titulo: string
  mensaje?: string
  accion?: ReactNode
  icono?: string
}

export function EstadoVacio({ titulo, mensaje, accion, icono = '🍽️' }: EstadoVacioProps) {
  return (
    <div className="flex flex-col items-center rounded-xl border border-dashed border-stone-300 bg-white px-6 py-12 text-center">
      <span className="text-4xl" aria-hidden>
        {icono}
      </span>
      <h3 className="mt-3 text-base font-semibold text-stone-800">{titulo}</h3>
      {mensaje && <p className="mt-1 max-w-sm text-sm text-stone-500">{mensaje}</p>}
      {accion && <div className="mt-4">{accion}</div>}
    </div>
  )
}
