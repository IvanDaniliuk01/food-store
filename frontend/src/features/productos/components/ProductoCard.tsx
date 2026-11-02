import { Button, Card } from '../../../shared/ui'
import { formatearPrecio } from '../../../shared/utils/formato'
import { useCartStore } from '../../../store/cartStore'
import { esVendible, type Producto } from '../types/producto'
import { ProductoImagen } from './ProductoImagen'

export function ProductoCard({ producto }: { producto: Producto }) {
  const agregar = useCartStore((s) => s.agregar)
  const enCarrito = useCartStore((s) => s.items.find((i) => i.producto_id === producto.id)?.cantidad ?? 0)
  const vendible = esVendible(producto)
  const sinMasStock = enCarrito >= producto.stock

  let etiqueta: string | null = null
  if (!producto.disponible) etiqueta = 'No disponible'
  else if (producto.stock < 1) etiqueta = 'Sin stock'

  return (
    <Card className="flex flex-col overflow-hidden" data-testid="producto-card">
      <div className="relative">
        <ProductoImagen nombre={producto.nombre} url={producto.imagen_url} className={`h-40 w-full ${vendible ? '' : 'grayscale'}`} />
        <span className="absolute top-2 left-2 rounded-full bg-white/90 px-2 py-0.5 text-xs font-medium text-stone-700">
          {producto.categoria.nombre}
        </span>
        {etiqueta && (
          <span className="absolute top-2 right-2 rounded-full bg-stone-900/85 px-2 py-0.5 text-xs font-semibold text-white">
            {etiqueta}
          </span>
        )}
      </div>
      <div className="flex flex-1 flex-col p-4">
        <h3 className="font-semibold text-stone-900">{producto.nombre}</h3>
        {producto.descripcion && <p className="mt-1 line-clamp-2 text-sm text-stone-500">{producto.descripcion}</p>}
        <div className="mt-auto flex items-end justify-between gap-2 pt-4">
          <div>
            <p className="text-lg font-bold text-stone-900">{formatearPrecio(producto.precio_base)}</p>
            {vendible && <p className="text-xs text-stone-500">Stock: {producto.stock}</p>}
          </div>
          <Button
            tamano="sm"
            disabled={!vendible || sinMasStock}
            onClick={() => agregar(producto)}
            aria-label={`Agregar ${producto.nombre} al carrito`}
          >
            {!vendible ? etiqueta : sinMasStock ? 'Máximo en carrito' : enCarrito > 0 ? `Agregar (${enCarrito})` : 'Agregar al carrito'}
          </Button>
        </div>
      </div>
    </Card>
  )
}

export function ProductoCardSkeleton() {
  return (
    <Card className="overflow-hidden" aria-hidden>
      <div className="h-40 animate-pulse bg-stone-200" />
      <div className="space-y-2 p-4">
        <div className="h-4 w-2/3 animate-pulse rounded bg-stone-200" />
        <div className="h-3 w-full animate-pulse rounded bg-stone-200" />
        <div className="flex justify-between pt-3">
          <div className="h-6 w-20 animate-pulse rounded bg-stone-200" />
          <div className="h-8 w-28 animate-pulse rounded bg-stone-200" />
        </div>
      </div>
    </Card>
  )
}
