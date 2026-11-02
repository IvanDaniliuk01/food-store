/** Primer mensaje de error de un campo de TanStack Form (los validadores devuelven string). */
export function primerError(errores: readonly unknown[]): string | undefined {
  const error = errores.find((e) => typeof e === 'string' && e.length > 0)
  return typeof error === 'string' ? error : undefined
}

export function requerido(valor: string, campo: string): string | undefined {
  return valor.trim() === '' ? `${campo} es obligatorio` : undefined
}

export function largo(valor: string, min: number, max: number, campo: string): string | undefined {
  const n = valor.trim().length
  if (n < min || n > max) return `${campo} debe tener entre ${min} y ${max} caracteres`
  return undefined
}
