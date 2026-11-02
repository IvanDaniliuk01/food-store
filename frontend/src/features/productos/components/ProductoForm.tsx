import { useForm } from '@tanstack/react-form'
import { handleApiError } from '../../../shared/api/handleApiError'
import { Aviso } from '../../../shared/components'
import { Button, Checkbox, Input, Select, Textarea } from '../../../shared/ui'
import { largo, primerError } from '../../../shared/utils/formulario'
import type { Categoria } from '../../categorias/types/categoria'
import type { Producto, ProductoCreate } from '../types/producto'

interface ProductoFormProps {
  producto: Producto | null
  categorias: Categoria[]
  onGuardar: (datos: ProductoCreate) => Promise<unknown>
  onCancelar: () => void
  error: unknown
}

function validarPrecio(valor: string): string | undefined {
  if (valor.trim() === '') return 'El precio es obligatorio'
  const n = Number(valor)
  if (Number.isNaN(n) || n < 0) return 'El precio debe ser un número mayor o igual a 0'
  if (Math.round(n * 100) !== n * 100) return 'Como máximo 2 decimales'
  return undefined
}

function validarStock(valor: string): string | undefined {
  const n = Number(valor)
  if (valor.trim() === '' || !Number.isInteger(n) || n < 0) return 'El stock debe ser un entero mayor o igual a 0'
  return undefined
}

function validarUrl(valor: string): string | undefined {
  const v = valor.trim()
  if (v === '') return undefined
  if (!/^https?:\/\//i.test(v)) return 'Debe empezar con http:// o https://'
  return v.length > 500 ? 'Máximo 500 caracteres' : undefined
}

/** Formulario de alta y edición de producto (TanStack Form). */
export function ProductoForm({ producto, categorias, onGuardar, onCancelar, error }: ProductoFormProps) {
  // Si el producto está en una categoría dada de baja, se ofrece igual para no forzar el cambio.
  const opciones =
    producto && !categorias.some((c) => c.id === producto.categoria_id) ? [...categorias, producto.categoria] : categorias

  const form = useForm({
    defaultValues: {
      nombre: producto?.nombre ?? '',
      descripcion: producto?.descripcion ?? '',
      precio_base: producto ? String(producto.precio_base) : '',
      stock: producto ? String(producto.stock) : '0',
      imagen_url: producto?.imagen_url ?? '',
      categoria_id: producto ? String(producto.categoria_id) : '',
      disponible: producto?.disponible ?? true,
    },
    onSubmit: async ({ value }) => {
      await onGuardar({
        nombre: value.nombre.trim(),
        descripcion: value.descripcion.trim() || null,
        precio_base: Number(value.precio_base),
        stock: Number(value.stock),
        imagen_url: value.imagen_url.trim() || null,
        categoria_id: Number(value.categoria_id),
        disponible: value.disponible,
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
      <form.Field name="nombre" validators={{ onChange: ({ value }) => largo(value, 2, 150, 'El nombre') }}>
        {(field) => (
          <Input
            label="Nombre"
            autoFocus
            value={field.state.value}
            onChange={(e) => field.handleChange(e.target.value)}
            onBlur={field.handleBlur}
            error={field.state.meta.isTouched ? primerError(field.state.meta.errors) : undefined}
          />
        )}
      </form.Field>
      <form.Field
        name="descripcion"
        validators={{ onChange: ({ value }) => (value.length > 500 ? 'Máximo 500 caracteres' : undefined) }}
      >
        {(field) => (
          <Textarea
            label="Descripción (opcional)"
            value={field.state.value}
            onChange={(e) => field.handleChange(e.target.value)}
            onBlur={field.handleBlur}
            error={field.state.meta.isTouched ? primerError(field.state.meta.errors) : undefined}
          />
        )}
      </form.Field>
      <div className="grid gap-4 sm:grid-cols-2">
        <form.Field name="precio_base" validators={{ onChange: ({ value }) => validarPrecio(value) }}>
          {(field) => (
            <Input
              label="Precio ($)"
              type="number"
              inputMode="decimal"
              min={0}
              step="0.01"
              value={field.state.value}
              onChange={(e) => field.handleChange(e.target.value)}
              onBlur={field.handleBlur}
              error={field.state.meta.isTouched ? primerError(field.state.meta.errors) : undefined}
            />
          )}
        </form.Field>
        <form.Field name="stock" validators={{ onChange: ({ value }) => validarStock(value) }}>
          {(field) => (
            <Input
              label="Stock"
              type="number"
              inputMode="numeric"
              min={0}
              step={1}
              value={field.state.value}
              onChange={(e) => field.handleChange(e.target.value)}
              onBlur={field.handleBlur}
              error={field.state.meta.isTouched ? primerError(field.state.meta.errors) : undefined}
            />
          )}
        </form.Field>
      </div>
      <form.Field
        name="categoria_id"
        validators={{ onChange: ({ value }) => (value === '' ? 'Elegí una categoría' : undefined) }}
      >
        {(field) => (
          <Select
            label="Categoría"
            value={field.state.value}
            onChange={(e) => field.handleChange(e.target.value)}
            onBlur={field.handleBlur}
            error={field.state.meta.isTouched ? primerError(field.state.meta.errors) : undefined}
          >
            <option value="">Elegí una categoría…</option>
            {opciones.map((c) => (
              <option key={c.id} value={c.id}>
                {c.nombre}
                {c.activo ? '' : ' (dada de baja)'}
              </option>
            ))}
          </Select>
        )}
      </form.Field>
      <form.Field name="imagen_url" validators={{ onChange: ({ value }) => validarUrl(value) }}>
        {(field) => (
          <Input
            label="URL de la imagen (opcional)"
            type="url"
            placeholder="https://…"
            value={field.state.value}
            onChange={(e) => field.handleChange(e.target.value)}
            onBlur={field.handleBlur}
            error={field.state.meta.isTouched ? primerError(field.state.meta.errors) : undefined}
          />
        )}
      </form.Field>
      <form.Field name="disponible">
        {(field) => (
          <Checkbox
            label="Disponible para la venta"
            ayuda="Si lo desmarcás, se sigue viendo en el catálogo pero no se puede comprar."
            checked={field.state.value}
            onChange={(e) => field.handleChange(e.target.checked)}
          />
        )}
      </form.Field>
      {error !== null && error !== undefined && <Aviso tipo="error">{handleApiError(error)}</Aviso>}
      <div className="flex justify-end gap-2 pt-2">
        <Button variante="secundario" onClick={onCancelar}>
          Cancelar
        </Button>
        <form.Subscribe selector={(s) => s.isSubmitting}>
          {(enviando) => (
            <Button type="submit" cargando={enviando}>
              {producto ? 'Guardar cambios' : 'Crear producto'}
            </Button>
          )}
        </form.Subscribe>
      </div>
    </form>
  )
}
