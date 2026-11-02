import { Link, useNavigate } from 'react-router-dom'
import { EstadoVacio } from '../../../shared/components'
import { Button, Card } from '../../../shared/ui'
import { formatearPrecio } from '../../../shared/utils/formato'
import { useCartStore } from '../../../store/cartStore'
import { ResumenCarrito } from '../components/ResumenCarrito'
import { useCarritoValidado } from '../hooks/useCarritoValidado'

export function CarritoPage() {
  const vaciar = useCartStore((s) => s.vaciar)
  const carrito = useCarritoValidado()
  const navigate = useNavigate()
  const unidades = carrito.validados.reduce((s, v) => s + v.item.cantidad, 0)

  if (carrito.validados.length === 0) {
    return (
      <EstadoVacio
        icono="🛒"
        titulo="Tu carrito está vacío"
        mensaje="Agregá productos desde el catálogo."
        accion={
          <Link to="/" className="font-medium text-marca-700 hover:underline">
            Ir al catálogo
          </Link>
        }
      />
    )
  }

  return (
    <div className="grid gap-6 lg:grid-cols-[1fr_320px]">
      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <h1 className="text-2xl font-bold text-stone-900">Tu carrito</h1>
          <Button variante="fantasma" tamano="sm" onClick={vaciar}>
            Vaciar carrito
          </Button>
        </div>
        <ResumenCarrito carrito={carrito} editable />
      </section>
      <aside>
        <Card className="sticky top-20 space-y-4 p-5">
          <h2 className="text-lg font-semibold text-stone-900">Resumen</h2>
          <dl className="space-y-2 text-sm">
            <div className="flex justify-between">
              <dt className="text-stone-600">Productos</dt>
              <dd>{unidades}</dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-stone-600">Subtotal</dt>
              <dd>{formatearPrecio(carrito.total)}</dd>
            </div>
            <div className="flex justify-between border-t border-stone-200 pt-2 text-base font-bold">
              <dt>Total</dt>
              <dd data-testid="total-carrito">{formatearPrecio(carrito.total)}</dd>
            </div>
          </dl>
          <Button className="w-full" disabled={carrito.hayProblemas || carrito.verificando} onClick={() => navigate('/checkout')}>
            {carrito.verificando ? 'Verificando precios…' : 'Confirmar pedido'}
          </Button>
          <Link to="/" className="block text-center text-sm font-medium text-marca-700 hover:underline">
            Seguir comprando
          </Link>
        </Card>
      </aside>
    </div>
  )
}
