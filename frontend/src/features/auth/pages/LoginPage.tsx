import { useForm } from '@tanstack/react-form'
import { useMutation } from '@tanstack/react-query'
import { Link, Navigate, useNavigate } from 'react-router-dom'
import { handleApiError } from '../../../shared/api/handleApiError'
import { Aviso } from '../../../shared/components'
import { Button, Card, Input } from '../../../shared/ui'
import { primerError, requerido } from '../../../shared/utils/formulario'
import { useAuthStore } from '../../../store/authStore'
import { useDestinoTrasLogin } from '../hooks/useDestinoTrasLogin'
import type { Credenciales } from '../types/auth'

export function LoginPage() {
  const usuario = useAuthStore((s) => s.usuario)
  const cargandoSesion = useAuthStore((s) => s.cargando)
  const login = useAuthStore((s) => s.login)
  const navigate = useNavigate()
  const destino = useDestinoTrasLogin()

  const mutation = useMutation({
    mutationFn: (credenciales: Credenciales) => login(credenciales),
    onSuccess: (u) => navigate(destino ?? (u.role === 'admin' ? '/admin' : '/'), { replace: true }),
  })

  const form = useForm({
    defaultValues: { username: '', password: '' },
    onSubmit: async ({ value }) => {
      await mutation.mutateAsync({ username: value.username.trim(), password: value.password }).catch(() => undefined)
    },
  })

  if (usuario && !cargandoSesion && !mutation.isPending && !mutation.isSuccess) {
    return <Navigate to={destino ?? '/'} replace />
  }

  return (
    <div className="mx-auto max-w-md py-6">
      <Card className="p-6">
        <h1 className="text-2xl font-bold text-stone-900">Iniciar sesión</h1>
        <p className="mt-1 text-sm text-stone-500">
          {destino ? 'Ingresá para continuar con tu pedido.' : 'Ingresá con tu usuario y contraseña.'}
        </p>
        <form
          className="mt-6 space-y-4"
          noValidate
          onSubmit={(e) => {
            e.preventDefault()
            e.stopPropagation()
            void form.handleSubmit()
          }}
        >
          <form.Field name="username" validators={{ onChange: ({ value }) => requerido(value, 'El usuario') }}>
            {(field) => (
              <Input
                label="Usuario"
                name={field.name}
                autoComplete="username"
                autoFocus
                value={field.state.value}
                onChange={(e) => field.handleChange(e.target.value)}
                onBlur={field.handleBlur}
                error={field.state.meta.isTouched ? primerError(field.state.meta.errors) : undefined}
              />
            )}
          </form.Field>
          <form.Field name="password" validators={{ onChange: ({ value }) => requerido(value, 'La contraseña') }}>
            {(field) => (
              <Input
                label="Contraseña"
                type="password"
                name={field.name}
                autoComplete="current-password"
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
                Ingresar
              </Button>
            )}
          </form.Subscribe>
        </form>
        <p className="mt-6 text-center text-sm text-stone-600">
          ¿No tenés cuenta?{' '}
          <Link to="/register" state={destino ? { desde: destino } : undefined} className="font-medium text-marca-700 hover:underline">
            Registrate
          </Link>
        </p>
      </Card>
    </div>
  )
}
