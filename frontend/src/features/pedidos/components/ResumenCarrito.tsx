import { Link } from 'react-router-dom'
import { handleApiError } from '../../../shared/api/handleApiError'
import { Aviso } from '../../../shared/components'
import { Button } from '../../../shared/ui'
import { formatearPrecio } from '../../../shared/utils/formato'
import { useCartStore } from '../../../store/cartStore'
import { ProductoImagen } from '../../productos/components/ProductoImagen'
import type { useCarritoValidado } from '../hooks/useCarritoValidado'

interface ResumenCarritoProps {
  carrito: ReturnType<typeof useCarritoValidado>
  /** Permite cambiar cantidades y quitar ítems (en el checkout es solo lectura). */
  editable: boolean
}

/** Lista de ítems del carrito con precios vigentes y avisos de la revalidación. */
export function ResumenCarrito({ carrito, editable }: ResumenCarritoProps) {
  const cambiarCantidad = useCartStore((s) => s.cambiarCantidad)
  const quitar = useCartStore((s) => s.quitar)
  const sincronizar = useCartStore((s) => s.sincronizar)

  return (
    <div className="space-y-3">
      {(carrito.hayProblemas || carrito.hayCambiosDePrecio) && (
        <Aviso tipo="advertencia">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span>
              {carrito.hayProblemas
                ? 'Algunos productos cambiaron de stock o ya no se venden. Ajustá el carrito para continuar.'
                : 'Algunos precios cambiaron desde que los agregaste. Se cobra el precio actual.'}
            </span>
            <Button tamano="sm" variante="secundario" onClick={() => sincronizar(carrito.vigentes)}>
              Ajustar carrito
            </Button>
          </div>
        </Aviso>
      )}
      {carrito.errorDeRed !== null && <Aviso tipo="error">{handleApiError(carrito.errorDeRed)}</Aviso>}

      <ul className="divide-y divide-stone-100 rounded-xl bg-white shadow-sm ring-1 ring-stone-200">
        {carrito.validados.map(({ item, problema, precioCambio, precioVigente, actual }) => (
          <li key={item.producto_id} className="flex flex-wrap items-center gap-4 p-4 sm:flex-nowrap" data-testid="item-carrito">
            <ProductoImagen nombre={item.nombre} url={item.imagen_url} className="size-16 shrink-0 rounded-lg text-xl" />
            <div className="min-w-0 flex-1">
              <p className="font-medium text-stone-900">{item.nombre}</p>
              <p className="text-sm text-stone-500">
                {formatearPrecio(precioVigente)} c/u
                {precioCambio && (
                  <span className="ml-2 text-xs text-amber-700">(antes {formatearPrecio(item.precio_unitario)})</span>
                )}
              </p>
              {problema && <p className="mt-1 text-sm font-medium text-red-600">{problema}</p>}
            </div>
            {editable ? (
              <div className="flex items-center gap-1" aria-label={`Cantidad de ${item.nombre}`}>
                <Button tamano="sm" variante="secundario" aria-label="Restar uno" onClick={() => cambiarCantidad(item.producto_id, item.cantidad - 1)}>
                  −
                </Button>
                <span className="w-8 text-center font-medium" data-testid="cantidad">
                  {item.cantidad}
                </span>
                <Button
                  tamano="sm"
                  variante="secundario"
                  aria-label="Sumar uno"
                  disabled={item.cantidad >= (actual?.stock ?? item.stock)}
                  onClick={() => cambiarCantidad(item.producto_id, item.cantidad + 1)}
                >
                  +
                </Button>
              </div>
            ) : (
              <span className="text-sm text-stone-600">× {item.cantidad}</span>
            )}
            <p className="w-28 text-right font-semibold text-stone-900">{formatearPrecio(precioVigente * item.cantidad)}</p>
            {editable && (
              <Button tamano="sm" variante="fantasma" className="text-red-700 hover:bg-red-50" onClick={() => quitar(item.producto_id)}>
                Quitar
              </Button>
            )}
          </li>
        ))}
      </ul>
      {!editable && (
        <p className="text-right text-sm">
          <Link to="/carrito" className="font-medium text-marca-700 hover:underline">
            Modificar carrito
          </Link>
        </p>
      )}
    </div>
  )
}
