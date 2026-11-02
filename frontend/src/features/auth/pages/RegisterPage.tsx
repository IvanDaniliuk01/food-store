import { useForm } from '@tanstack/react-form'
import { useMutation } from '@tanstack/react-query'
import { Link, Navigate, useNavigate } from 'react-router-dom'
import { handleApiError } from '../../../shared/api/handleApiError'
import { Aviso } from '../../../shared/components'
import { Button, Card, Input } from '../../../shared/ui'
import { largo, primerError } from '../../../shared/utils/formulario'
import { useAuthStore } from '../../../store/authStore'
import { registrar } from '../api/auth'
import { useDestinoTrasLogin } from '../hooks/useDestinoTrasLogin'
import type { UserCreate } from '../types/auth'

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
const USERNAME = /^[A-Za-z0-9._-]+$/

export function RegisterPage() {
  const usuario = useAuthStore((s) => s.usuario)
  const cargandoSesion = useAuthStore((s) => s.cargando)
  const login = useAuthStore((s) => s.login)
  const navigate = useNavigate()
  const destino = useDestinoTrasLogin()

  // Registro y, con las mismas credenciales, inicio de sesión automático.
  const mutation = useMutation({
    mutationFn: async (datos: UserCreate) => {
      await registrar(datos)
      return login({ username: datos.username, password: datos.password })
    },
    onSuccess: () => navigate(destino ?? '/', { replace: true }),
  })

  const form = useForm({
    defaultValues: { username: '', full_name: '', email: '', password: '', confirmacion: '' },
    onSubmit: async ({ value }) => {
      await mutation
        .mutateAsync({
          username: value.username.trim(),
          full_name: value.full_name.trim(),
          email: value.email.trim(),
          password: value.password,
        })
        .catch(() => undefined)
    },
  })

  if (usuario && !cargandoSesion && !mutation.isPending && !mutation.isSuccess) {
    return <Navigate to="/" replace />
  }

  return (
    <div className="mx-auto max-w-md py-6">
      <Card className="p-6">
        <h1 className="text-2xl font-bold text-stone-900">Crear cuenta</h1>
        <p className="mt-1 text-sm text-stone-500">Registrate para hacer pedidos y seguirlos.</p>
        <form
          className="mt-6 space-y-4"
          noValidate
          onSubmit={(e) => {
            e.preventDefault()
            e.stopPropagation()
            void form.handleSubmit()
          }}
        >
          <form.Field
            name="full_name"
            validators={{ onChange: ({ value }) => largo(value, 2, 100, 'El nombre') }}
          >
            {(field) => (
              <Input
                label="Nombre completo"
                autoComplete="name"
                autoFocus
                value={field.state.value}
                onChange={(e) => field.handleChange(e.target.value)}
                onBlur={field.handleBlur}
                error={field.state.meta.isTouched ? primerError(field.state.meta.errors) : undefined}
              />
            )}
          </form.Field>
          <form.Field
            name="username"
            validators={{
              onChange: ({ value }) =>
                largo(value, 3, 50, 'El usuario') ??
                (USERNAME.test(value.trim()) ? undefined : 'Solo letras, números, punto, guion y guion bajo'),
            }}
          >
            {(field) => (
              <Input
                label="Usuario"
                autoComplete="username"
                ayuda="Lo vas a usar para ingresar."
                value={field.state.value}
                onChange={(e) => field.handleChange(e.target.value)}
                onBlur={field.handleBlur}
                error={field.state.meta.isTouched ? primerError(field.state.meta.errors) : undefined}
              />
            )}
          </form.Field>
          <form.Field
            name="email"
            validators={{ onChange: ({ value }) => (EMAIL.test(value.trim()) ? undefined : 'Ingresá un email válido') }}
          >
            {(field) => (
              <Input
                label="Email"
                type="email"
                autoComplete="email"
                value={field.state.value}
                onChange={(e) => field.handleChange(e.target.value)}
                onBlur={field.handleBlur}
                error={field.state.meta.isTouched ? primerError(field.state.meta.errors) : undefined}
              />
            )}
          </form.Field>
          <form.Field
            name="password"
            validators={{
              onChange: ({ value }) =>
                value.length < 8 ? 'Mínimo 8 caracteres' : value.length > 72 ? 'Máximo 72 caracteres' : undefined,
            }}
          >
            {(field) => (
              <Input
                label="Contraseña"
                type="password"
                autoComplete="new-password"
                value={field.state.value}
                onChange={(e) => field.handleChange(e.target.value)}
                onBlur={field.handleBlur}
                error={field.state.meta.isTouched ? primerError(field.state.meta.errors) : undefined}
              />
            )}
          </form.Field>
          <form.Field
            name="confirmacion"
            validators={{
              onChangeListenTo: ['password'],
              onChange: ({ value, fieldApi }) =>
                value !== fieldApi.form.getFieldValue('password') ? 'Las contraseñas no coinciden' : undefined,
            }}
          >
            {(field) => (
              <Input
                label="Repetir contraseña"
                type="password"
                autoComplete="new-password"
                value={field.state.value}
                onChange={(e) => field.handleChange(e.target.value)}
                onBlur={field.handleBlur}
                error={field.state.meta.isTouched ? primerError(field.state.meta.errors) : undefined}
              />
            )}
          </form.Field>
          {mutation.isError && <Aviso tipo="error">{handleApiError(mutation.error)}</Aviso>}
          <form.Subscribe selector={(s) => s.isSubmitting}>
            {(enviando) => (
              <Button type="submit" className="w-full" cargando={enviando}>
                Crear cuenta
              </Button>
            )}
          </form.Subscribe>
        </form>
        <p className="mt-6 text-center text-sm text-stone-600">
          ¿Ya tenés cuenta?{' '}
          <Link to="/login" state={destino ? { desde: destino } : undefined} className="font-medium text-marca-700 hover:underline">
            Iniciá sesión
          </Link>
        </p>
      </Card>
    </div>
  )
}
