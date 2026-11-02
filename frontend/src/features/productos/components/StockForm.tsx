import { useForm } from '@tanstack/react-form'
import { handleApiError } from '../../../shared/api/handleApiError'
import { Aviso } from '../../../shared/components'
import { Button, Checkbox, Input } from '../../../shared/ui'
import { primerError } from '../../../shared/utils/formulario'
import type { Producto, ProductoStockUpdate } from '../types/producto'

interface StockFormProps {
  producto: Producto
  onGuardar: (datos: ProductoStockUpdate) => Promise<unknown>
  onCancelar: () => void
  error: unknown
}

/** Cambio rápido de stock y disponibilidad (PATCH /productos/{id}/stock). */
export function StockForm({ producto, onGuardar, onCancelar, error }: StockFormProps) {
  const form = useForm({
    defaultValues: { stock: String(producto.stock), disponible: producto.disponible },
    onSubmit: async ({ value }) => {
      await onGuardar({ stock: Number(value.stock), disponible: value.disponible }).catch(() => undefined)
    },
  })

  return (
    <form
      className="space-y-4"
      noValidate
      onSubmit={(e) => {
        e.preventDefault()
        e.stopPropagation()
        void form.handleSubmit()
      }}
    >
      <p className="text-sm text-stone-600">
        Producto: <strong className="text-stone-900">{producto.nombre}</strong>
      </p>
      <form.Field
        name="stock"
        validators={{
          onChange: ({ value }) => {
            const n = Number(value)
            return value.trim() === '' || !Number.isInteger(n) || n < 0 ? 'Debe ser un entero mayor o igual a 0' : undefined
          },
        }}
      >
        {(field) => (
          <Input
            label="Stock"
            type="number"
            min={0}
            step={1}
            autoFocus
            value={field.state.value}
            onChange={(e) => field.handleChange(e.target.value)}
            onBlur={field.handleBlur}
            error={primerError(field.state.meta.errors)}
          />
        )}
      </form.Field>
      <form.Field name="disponible">
        {(field) => (
          <Checkbox label="Disponible para la venta" checked={field.state.value} onChange={(e) => field.handleChange(e.target.checked)} />
        )}
      </form.Field>
      {error !== null && error !== undefined && <Aviso tipo="error">{handleApiError(error)}</Aviso>}
      <div className="flex justify-end gap-2">
        <Button variante="secundario" onClick={onCancelar}>
          Cancelar
        </Button>
        <form.Subscribe selector={(s) => s.isSubmitting}>
          {(enviando) => (
            <Button type="submit" cargando={enviando}>
              Guardar
            </Button>
          )}
        </form.Subscribe>
      </div>
    </form>
  )
}
