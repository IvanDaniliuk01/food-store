import { useState } from 'react'
import { Link, NavLink, useNavigate } from 'react-router-dom'
import { useAuthStore } from '../../store/authStore'
import { useCartStore } from '../../store/cartStore'
import { Button } from '../ui'

function enlace({ isActive }: { isActive: boolean }): string {
  return `rounded-md px-3 py-2 text-sm font-medium transition-colors ${
    isActive ? 'bg-marca-50 text-marca-700' : 'text-stone-700 hover:bg-stone-100'
  }`
}

export function Navbar() {
  const usuario = useAuthStore((s) => s.usuario)
  const logout = useAuthStore((s) => s.logout)
  const cantidad = useCartStore((s) => s.items.reduce((suma, i) => suma + i.cantidad, 0))
  const navigate = useNavigate()
  const [abierto, setAbierto] = useState(false)

  const cerrarSesion = async () => {
    setAbierto(false)
    await logout()
    navigate('/login')
  }

  const enlaces = (
    <>
      <NavLink to="/" end className={enlace} onClick={() => setAbierto(false)}>
        Catálogo
      </NavLink>
      <NavLink to="/carrito" className={enlace} onClick={() => setAbierto(false)}>
        Carrito
        {cantidad > 0 && (
          <span className="ml-1.5 rounded-full bg-marca-600 px-1.5 py-0.5 text-xs font-semibold text-white" aria-label={`${cantidad} productos`}>
            {cantidad}
          </span>
        )}
      </NavLink>
      {usuario && (
        <NavLink to="/mis-pedidos" className={enlace} onClick={() => setAbierto(false)}>
          Mis pedidos
        </NavLink>
      )}
      {usuario?.role === 'admin' && (
        <NavLink to="/admin" className={enlace} onClick={() => setAbierto(false)}>
          Panel admin
        </NavLink>
      )}
    </>
  )

  const sesion = usuario ? (
    <div className="flex items-center gap-3">
      <div className="text-right leading-tight">
        <p className="text-sm font-medium text-stone-900">{usuario.full_name}</p>
        <p className="text-xs text-stone-500">
          {usuario.username} · {usuario.role === 'admin' ? 'Administrador' : 'Cliente'}
        </p>
      </div>
      <Button variante="secundario" tamano="sm" onClick={() => void cerrarSesion()}>
        Cerrar sesión
      </Button>
    </div>
  ) : (
    <div className="flex items-center gap-2">
      <Link to="/login" onClick={() => setAbierto(false)} className="rounded-lg px-2.5 py-1.5 text-sm font-medium text-stone-700 hover:bg-stone-100">
        Ingresar
      </Link>
      <Link to="/register" onClick={() => setAbierto(false)} className="rounded-lg bg-marca-600 px-2.5 py-1.5 text-sm font-medium text-white hover:bg-marca-700">
        Crear cuenta
      </Link>
    </div>
  )

  return (
    <header className="sticky top-0 z-40 border-b border-stone-200 bg-white/95 backdrop-blur">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-4">
        <Link to="/" className="flex items-center gap-2 text-lg font-bold text-stone-900">
          <span aria-hidden>🍕</span> Food Store
        </Link>
        <nav className="hidden items-center gap-1 md:flex" aria-label="Principal">
          {enlaces}
        </nav>
        <div className="hidden md:block">{sesion}</div>
        <button
          type="button"
          className="rounded-md p-2 text-stone-700 hover:bg-stone-100 md:hidden"
          aria-label="Abrir menú"
          aria-expanded={abierto}
          onClick={() => setAbierto((v) => !v)}
        >
          ☰
        </button>
      </div>
      {abierto && (
        <div className="space-y-3 border-t border-stone-200 px-4 py-3 md:hidden">
          <nav className="flex flex-col gap-1" aria-label="Principal móvil">
            {enlaces}
          </nav>
          {sesion}
        </div>
      )}
    </header>
  )
}
