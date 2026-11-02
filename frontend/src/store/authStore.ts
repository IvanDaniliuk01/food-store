import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { registrarInvalidacionDeSesion } from '../shared/api/axiosInstance'
import { queryClient } from '../shared/api/queryClient'
import * as authApi from '../features/auth/api/auth'
import type { Credenciales, UserPublic } from '../features/auth/types/auth'

interface AuthState {
  usuario: UserPublic | null
  /** true mientras checkSession confirma la sesión al montar la aplicación. */
  cargando: boolean
  login: (credenciales: Credenciales) => Promise<UserPublic>
  logout: () => Promise<void>
  checkSession: () => Promise<void>
  limpiar: () => void
}

export const useAuthStore = create<AuthState>()(
  persist(
    (set, get) => ({
      usuario: null,
      cargando: true,
      login: async (credenciales) => {
        await authApi.login(credenciales)
        const usuario = await authApi.obtenerPerfil()
        // Los datos cacheados de otro usuario (p. ej. «mis pedidos») no deben verse.
        queryClient.removeQueries({ queryKey: ['pedidos'] })
        set({ usuario, cargando: false })
        return usuario
      },
      logout: async () => {
        try {
          await authApi.logout()
        } finally {
          get().limpiar()
        }
      },
      checkSession: async () => {
        set({ cargando: true })
        try {
          const usuario = await authApi.obtenerPerfil()
          set({ usuario, cargando: false })
        } catch {
          set({ usuario: null, cargando: false })
        }
      },
      limpiar: () => {
        queryClient.removeQueries({ queryKey: ['pedidos'] })
        queryClient.removeQueries({ queryKey: ['usuarios'] })
        set({ usuario: null, cargando: false })
      },
    }),
    {
      name: 'food-store-auth',
      // Solo se persiste el usuario (nombre, email, rol). El token nunca pasa por el frontend.
      partialize: (state) => ({ usuario: state.usuario }),
    },
  ),
)

// Ante un 401 o una cuenta desactivada, el interceptor de Axios limpia la sesión.
registrarInvalidacionDeSesion(() => {
  if (useAuthStore.getState().usuario) useAuthStore.getState().limpiar()
})
