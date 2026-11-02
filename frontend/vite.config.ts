import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

export default defineConfig({
  plugins: [react(), tailwindcss()],
  // Puerto fijo: debe coincidir con FRONTEND_ORIGIN del backend (CORS).
  server: { port: 5173, strictPort: true },
  build: {
    rollupOptions: {
      output: {
        // Las librerías van en un archivo aparte: cambian menos que el código de la app.
        manualChunks: (id) => (id.includes('node_modules') ? 'vendor' : undefined),
      },
    },
  },
})
