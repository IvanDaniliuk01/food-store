import { useForm } from '@tanstack/react-form'
import { Button, Input, Textarea } from '../../../shared/ui'
import { primerError } from '../../../shared/utils/formulario'
import { FORMAS_PAGO, type FormaPago } from '../types/pedido'

export interface DatosEntrega {
  direccion_entrega: string
  forma_pago: FormaPago
  notas: string | null
}

interface CheckoutFormProps {
  onConfirmar: (datos: DatosEntrega) => Promise<unknown>
  deshabilitado: boolean
  textoBoton: string
}

/** Dirección, forma de pago y notas del pedido (TanStack Form, mismas reglas que RN-06). */
export function CheckoutForm({ onConfirmar, deshabilitado, textoBoton }: CheckoutFormProps) {
  const form = useForm({
    defaultValues: { direccion_entrega: '', forma_pago: 'EFECTIVO' as FormaPago, notas: '' },
    onSubmit: async ({ value }) => {
      await onConfirmar({
        direccion_entrega: value.direccion_entrega.trim(),
        forma_pago: value.forma_pago,
        notas: value.notas.trim() || null,
      }).catch(() => undefined)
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
      <form.Field
        name="direccion_entrega"
        validators={{
          onChange: ({ value }) => {
            const n = value.trim().length
            return n < 5 || n > 200 ? 'La dirección debe tener entre 5 y 200 caracteres' : undefined
          },
        }}
      >
        {(field) => (
          <Input
            label="Dirección de entrega"
            placeholder="Calle, número, piso y depto."
            autoComplete="street-address"
            value={field.state.value}
            onChange={(e) => field.handleChange(e.target.value)}
            onBlur={field.handleBlur}
            error={field.state.meta.isTouched ? primerError(field.state.meta.errors) : undefined}
          />
        )}
      </form.Field>
      <form.Field name="forma_pago">
        {(field) => (
          <fieldset>
            <legend className="text-sm font-medium text-stone-700">Forma de pago</legend>
            <div className="mt-2 grid gap-2 sm:grid-cols-2">
              {FORMAS_PAGO.map((opcion) => (
                <label
                  key={opcion.valor}
                  className={`flex cursor-pointer items-center gap-2 rounded-lg border px-3 py-2.5 text-sm ${
                    field.state.value === opcion.valor ? 'border-marca-500 bg-marca-50 ring-1 ring-marca-500' : 'border-stone-300'
                  }`}
                >
                  <input
                    type="radio"
                    name={field.name}
                    value={opcion.valor}
                    checked={field.state.value === opcion.valor}
                    onChange={() => field.handleChange(opcion.valor)}
                    className="accent-marca-600"
                  />
                  {opcion.texto}
                </label>
              ))}
            </div>
            <p className="mt-1 text-xs text-stone-500">El pago se coordina al entregar: no hay pasarela de pago.</p>
          </fieldset>
        )}
      </form.Field>
      <form.Field
        name="notas"
        validators={{ onChange: ({ value }) => (value.length > 300 ? 'Máximo 300 caracteres' : undefined) }}
      >
        {(field) => (
          <Textarea
            label="Notas (opcional)"
            placeholder="Ej: tocar timbre, sin cebolla…"
            value={field.state.value}
            onChange={(e) => field.handleChange(e.target.value)}
            onBlur={field.handleBlur}
            error={primerError(field.state.meta.errors)}
          />
        )}
      </form.Field>
      <form.Subscribe selector={(s) => s.isSubmitting}>
        {(enviando) => (
          <Button type="submit" className="w-full" cargando={enviando} disabled={deshabilitado}>
            {textoBoton}
          </Button>
        )}
      </form.Subscribe>
    </form>
  )
}
