import { Card } from '../../../shared/ui'

interface ResumenCardProps {
  titulo: string
  valor: string
  icono: string
  acento: string
  detalle?: string
}

export function ResumenCard({ titulo, valor, icono, acento, detalle }: ResumenCardProps) {
  return (
    <Card className="flex items-start gap-4 p-5" data-testid="resumen-card">
      <span className={`flex size-11 shrink-0 items-center justify-center rounded-xl text-xl ${acento}`} aria-hidden>
        {icono}
      </span>
      <div>
        <p className="text-sm text-stone-500">{titulo}</p>
        <p className="text-2xl font-bold text-stone-900">{valor}</p>
        {detalle && <p className="text-xs text-stone-500">{detalle}</p>}
      </div>
    </Card>
  )
}
