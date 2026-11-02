import type { ReactNode } from 'react'

interface ModalProps {
  abierto: boolean
  titulo: string
  onCerrar: () => void
  children: ReactNode
  ancho?: 'md' | 'lg' | 'xl'
}

const ANCHOS = { md: 'sm:max-w-md', lg: 'sm:max-w-lg', xl: 'sm:max-w-2xl' }

/**
 * Diálogo modal sobre el elemento nativo <dialog>: el navegador maneja el foco y la tecla Escape.
 * Se cierra con Escape, con el botón ✕ o haciendo clic en el fondo.
 */
export function Modal({ abierto, titulo, onCerrar, children, ancho = 'lg' }: ModalProps) {
  if (!abierto) return null

  return (
    <dialog
      ref={(dialogo) => {
        if (dialogo && !dialogo.open) dialogo.showModal()
      }}
      aria-label={titulo}
      onCancel={(e) => {
        e.preventDefault()
        onCerrar()
      }}
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onCerrar()
      }}
      className={`m-auto max-h-[92vh] w-[calc(100%-1rem)] overflow-y-auto rounded-2xl bg-white p-0 shadow-xl backdrop:bg-stone-900/50 ${ANCHOS[ancho]}`}
    >
      <div className="sticky top-0 z-10 flex items-center justify-between border-b border-stone-200 bg-white px-5 py-3">
        <h2 className="text-lg font-semibold text-stone-900">{titulo}</h2>
        <button
          type="button"
          onClick={onCerrar}
          className="rounded-md p-1 text-stone-500 hover:bg-stone-100 hover:text-stone-800"
          aria-label="Cerrar"
        >
          ✕
        </button>
      </div>
      <div className="px-5 py-4">{children}</div>
    </dialog>
  )
}
