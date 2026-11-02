import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import type { Producto } from '../features/productos/types/producto'

export interface CartItem {
  producto_id: number
  nombre: string
  precio_unitario: number
  cantidad: number
  /** Stock conocido al agregar o revalidar: tope de la cantidad. */
  stock: number
  imagen_url: string | null
}

interface CartState {
  items: CartItem[]
  agregar: (producto: Producto, cantidad?: number) => void
  quitar: (productoId: number) => void
  cambiarCantidad: (productoId: number, cantidad: number) => void
  vaciar: () => void
  total: () => number
  cantidadTotal: () => number
  /** Aplica precios y stock vigentes; quita los productos que ya no existen o no se venden. */
  sincronizar: (vigentes: Map<number, Producto | null>) => void
}

function tope(cantidad: number, stock: number): number {
  return Math.max(1, Math.min(Math.floor(cantidad), stock))
}

export const useCartStore = create<CartState>()(
  persist(
    (set, get) => ({
      items: [],
      agregar: (producto, cantidad = 1) => {
        if (!producto.disponible || producto.stock < 1) return
        const existente = get().items.find((i) => i.producto_id === producto.id)
        if (existente) {
          set({
            items: get().items.map((i) =>
              i.producto_id === producto.id
                ? { ...i, stock: producto.stock, precio_unitario: producto.precio_base, cantidad: tope(i.cantidad + cantidad, producto.stock) }
                : i,
            ),
          })
          return
        }
        set({
          items: [
            ...get().items,
            {
              producto_id: producto.id,
              nombre: producto.nombre,
              precio_unitario: producto.precio_base,
              cantidad: tope(cantidad, producto.stock),
              stock: producto.stock,
              imagen_url: producto.imagen_url,
            },
          ],
        })
      },
      quitar: (productoId) => set({ items: get().items.filter((i) => i.producto_id !== productoId) }),
      cambiarCantidad: (productoId, cantidad) => {
        if (cantidad < 1) {
          get().quitar(productoId)
          return
        }
        set({
          items: get().items.map((i) => (i.producto_id === productoId ? { ...i, cantidad: tope(cantidad, i.stock) } : i)),
        })
      },
      vaciar: () => set({ items: [] }),
      total: () => get().items.reduce((suma, i) => suma + i.precio_unitario * i.cantidad, 0),
      cantidadTotal: () => get().items.reduce((suma, i) => suma + i.cantidad, 0),
      sincronizar: (vigentes) => {
        const items: CartItem[] = []
        for (const item of get().items) {
          const producto = vigentes.get(item.producto_id)
          if (producto === undefined) {
            items.push(item) // todavía sin datos del servidor: se deja como está
            continue
          }
          if (producto === null || !producto.disponible || producto.stock < 1) continue
          items.push({
            ...item,
            nombre: producto.nombre,
            precio_unitario: producto.precio_base,
            stock: producto.stock,
            imagen_url: producto.imagen_url,
            cantidad: tope(item.cantidad, producto.stock),
          })
        }
        set({ items })
      },
    }),
    { name: 'food-store-carrito', partialize: (state) => ({ items: state.items }) },
  ),
)
