import { Link, useNavigate } from 'react-router-dom'
import { handleApiError } from '../../../shared/api/handleApiError'
import { Aviso, EstadoVacio } from '../../../shared/components'
import { Card } from '../../../shared/ui'
import { formatearPrecio } from '../../../shared/utils/formato'
import { useCartStore } from '../../../store/cartStore'
import { CheckoutForm } from '../components/CheckoutForm'
import { ResumenCarrito } from '../components/ResumenCarrito'
import { useCarritoValidado } from '../hooks/useCarritoValidado'
import { useCrearPedido } from '../hooks/usePedidos'

export function CheckoutPage() {
  const vaciar = useCartStore((s) => s.vaciar)
  const carrito = useCarritoValidado()
  const crearPedido = useCrearPedido()
  const navigate = useNavigate()

  if (carrito.validados.length === 0) {
    return (
      <EstadoVacio
        icono="🛒"
        titulo="No hay nada para confirmar"
        mensaje="Tu carrito está vacío."
        accion={
          <Link to="/" className="font-medium text-marca-700 hover:underline">
            Ir al catálogo
          </Link>
        }
      />
    )
  }

  return (
    <div className="grid gap-6 lg:grid-cols-[1fr_380px]">
      <section className="space-y-3">
        <h1 className="text-2xl font-bold text-stone-900">Confirmar pedido</h1>
        <ResumenCarrito carrito={carrito} editable={false} />
      </section>
      <aside>
        <Card className="space-y-4 p-5">
          <div className="flex items-baseline justify-between">
            <h2 className="text-lg font-semibold text-stone-900">Entrega y pago</h2>
            <p className="text-lg font-bold" data-testid="total-checkout">
              {formatearPrecio(carrito.total)}
            </p>
          </div>
          {crearPedido.isError && <Aviso tipo="error">{handleApiError(crearPedido.error)}</Aviso>}
          <CheckoutForm
            deshabilitado={carrito.hayProblemas || carrito.verificando}
            textoBoton={carrito.hayProblemas ? 'Ajustá el carrito para continuar' : 'Confirmar pedido'}
            onConfirmar={async (entrega) => {
              try {
                const pedido = await crearPedido.mutateAsync({
                  ...entrega,
                  items: carrito.validados.map(({ item }) => ({ producto_id: item.producto_id, cantidad: item.cantidad })),
                })
                vaciar()
                navigate('/mis-pedidos', { replace: true, state: { pedidoCreado: pedido.id } })
              } catch (error) {
                // El stock o el precio pudieron cambiar mientras completaba el formulario.
                await carrito.refrescar()
                throw error
              }
            }}
          />
        </Card>
      </aside>
    </div>
  )
}
