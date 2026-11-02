import { useQueries } from '@tanstack/react-query'
import { statusDeError } from '../../../shared/api/handleApiError'
import { useCartStore, type CartItem } from '../../../store/cartStore'
import { obtenerProducto } from '../../productos/api/productos'
import type { Producto } from '../../productos/types/producto'

export interface ItemValidado {
  item: CartItem
  /** undefined: cargando; null: el producto ya no existe o fue dado de baja. */
  actual: Producto | null | undefined
  /** Impide confirmar el pedido. */
  problema: string | null
  precioCambio: boolean
  precioVigente: number
}

/** El producto actual o null si el servidor responde 404 (inexistente o dado de baja). */
async function productoVigente(id: number): Promise<Producto | null> {
  try {
    return await obtenerProducto(id)
  } catch (error) {
    if (statusDeError(error) === 404) return null
    throw error
  }
}

/**
 * Revalida cada ítem del carrito contra el servidor: precio, stock y si se sigue vendiendo.
 * El carrito guarda el precio del momento en que se agregó; el pedido se cobra al precio vigente.
 */
export function useCarritoValidado() {
  const items = useCartStore((s) => s.items)
  const consultas = useQueries({
    queries: items.map((item) => ({
      queryKey: ['productos', 'carrito', item.producto_id] as const,
      queryFn: () => productoVigente(item.producto_id),
      staleTime: 0,
    })),
  })

  const validados: ItemValidado[] = items.map((item, i) => {
    const actual = consultas[i]?.data
    let problema: string | null = null
    if (actual === null) problema = 'Este producto ya no está a la venta'
    else if (actual && !actual.disponible) problema = 'No disponible por el momento'
    else if (actual && actual.stock < 1) problema = 'Sin stock'
    else if (actual && item.cantidad > actual.stock) problema = `Solo quedan ${actual.stock} unidades`
    const precioVigente = actual ? actual.precio_base : item.precio_unitario
    return { item, actual, problema, precioVigente, precioCambio: Boolean(actual && actual.precio_base !== item.precio_unitario) }
  })

  const vigentes = new Map<number, Producto | null>()
  validados.forEach((v) => {
    if (v.actual !== undefined) vigentes.set(v.item.producto_id, v.actual)
  })

  return {
    validados,
    vigentes,
    verificando: consultas.some((c) => c.isPending),
    errorDeRed: consultas.find((c) => c.isError)?.error ?? null,
    hayProblemas: validados.some((v) => v.problema !== null),
    hayCambiosDePrecio: validados.some((v) => v.precioCambio),
    total: validados.reduce((suma, v) => suma + v.precioVigente * v.item.cantidad, 0),
    refrescar: () => Promise.all(consultas.map((c) => c.refetch())),
  }
}
