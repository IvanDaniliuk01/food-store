import { isAxiosError } from 'axios'

interface ErrorDeValidacion {
  loc?: (string | number)[]
  msg?: string
}

const NOMBRES_DE_CAMPO: Record<string, string> = {
  username: 'Usuario',
  full_name: 'Nombre completo',
  email: 'Email',
  password: 'Contraseña',
  nombre: 'Nombre',
  descripcion: 'Descripción',
  precio_base: 'Precio',
  imagen_url: 'URL de imagen',
  stock: 'Stock',
  categoria_id: 'Categoría',
  direccion_entrega: 'Dirección de entrega',
  forma_pago: 'Forma de pago',
  notas: 'Notas',
  cantidad: 'Cantidad',
  items: 'Productos',
}

function mensajeDeValidacion(error: ErrorDeValidacion): string {
  const campo = error.loc?.filter((parte) => parte !== 'body').at(-1)
  const nombre = typeof campo === 'string' ? (NOMBRES_DE_CAMPO[campo] ?? campo) : undefined
  const msg = (error.msg ?? 'valor inválido').replace(/^Value error, /, '')
  return nombre ? `${nombre}: ${msg}` : msg
}

/** Convierte cualquier error de la API en un mensaje legible para la pantalla. */
export function handleApiError(error: unknown): string {
  if (isAxiosError(error)) {
    if (!error.response) {
      return 'No se pudo conectar con el servidor. Revisá que el backend esté corriendo.'
    }
    const detail = (error.response.data as { detail?: unknown } | undefined)?.detail
    if (typeof detail === 'string') return detail
    if (Array.isArray(detail) && detail.length > 0) {
      return (detail as ErrorDeValidacion[]).map(mensajeDeValidacion).join(' · ')
    }
    return `Error ${error.response.status}`
  }
  if (error instanceof Error) return error.message
  return 'Ocurrió un error inesperado'
}

/** Código HTTP del error, si vino de la API. */
export function statusDeError(error: unknown): number | undefined {
  return isAxiosError(error) ? error.response?.status : undefined
}
