import type { Categoria } from '../../categorias/types/categoria'

export interface Producto {
  id: number
  nombre: string
  descripcion: string | null
  precio_base: number
  imagen_url: string | null
  stock: number
  disponible: boolean
  activo: boolean
  categoria_id: number
  categoria: Categoria
}

export interface ProductoCreate {
  nombre: string
  descripcion: string | null
  precio_base: number
  imagen_url: string | null
  stock: number
  disponible: boolean
  categoria_id: number
}

export type ProductoUpdate = Partial<ProductoCreate>

export interface ProductoStockUpdate {
  stock: number
  disponible: boolean
}

export interface ProductosPaginados {
  total: number
  items: Producto[]
}

export interface FiltrosProductos {
  skip: number
  limit: number
  search?: string
  categoria_id?: number
  disponible?: boolean
}

/** Un producto se puede comprar si está disponible y tiene stock (los inactivos no llegan al frontend). */
export function esVendible(producto: Pick<Producto, 'disponible' | 'stock'>): boolean {
  return producto.disponible && producto.stock > 0
}
