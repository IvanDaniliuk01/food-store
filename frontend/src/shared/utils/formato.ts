const moneda = new Intl.NumberFormat('es-AR', {
  style: 'currency',
  currency: 'ARS',
  minimumFractionDigits: 0,
  maximumFractionDigits: 2,
})

const fechaHora = new Intl.DateTimeFormat('es-AR', { dateStyle: 'short', timeStyle: 'short' })

export function formatearPrecio(monto: number): string {
  return moneda.format(monto)
}

export function formatearFecha(iso: string): string {
  return fechaHora.format(new Date(iso))
}
