import { QueryClient } from '@tanstack/react-query'
import { statusDeError } from './handleApiError'

/** Instancia única de TanStack Query. */
export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 30_000,
      refetchOnWindowFocus: false,
      // Reintenta solo errores de red o del servidor; un 4xx no va a cambiar reintentando.
      retry: (intentos, error) => {
        const status = statusDeError(error)
        if (status !== undefined && status < 500) return false
        return intentos < 2
      },
    },
  },
})
