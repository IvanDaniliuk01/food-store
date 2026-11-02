import type { ReactNode } from 'react'

type Tipo = 'error' | 'exito' | 'info' | 'advertencia'

const ESTILOS: Record<Tipo, string> = {
  error: 'border-red-200 bg-red-50 text-red-800',
  exito: 'border-emerald-200 bg-emerald-50 text-emerald-800',
  info: 'border-sky-200 bg-sky-50 text-sky-800',
  advertencia: 'border-amber-200 bg-amber-50 text-amber-900',
}

export function Aviso({ tipo, children }: { tipo: Tipo; children: ReactNode }) {
  return (
    <div role={tipo === 'error' ? 'alert' : 'status'} className={`rounded-lg border px-3 py-2 text-sm ${ESTILOS[tipo]}`}>
      {children}
    </div>
  )
}
