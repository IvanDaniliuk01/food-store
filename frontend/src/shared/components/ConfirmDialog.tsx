import type { ReactNode } from 'react'
import { Button, Modal } from '../ui'
import { Aviso } from './Aviso'

interface ConfirmDialogProps {
  abierto: boolean
  titulo: string
  children: ReactNode
  textoConfirmar: string
  onConfirmar: () => void
  onCancelar: () => void
  cargando?: boolean
  error?: string | null
  peligro?: boolean
}

export function ConfirmDialog({
  abierto,
  titulo,
  children,
  textoConfirmar,
  onConfirmar,
  onCancelar,
  cargando = false,
  error,
  peligro = true,
}: ConfirmDialogProps) {
  return (
    <Modal abierto={abierto} titulo={titulo} onCerrar={onCancelar} ancho="md">
      <div className="space-y-4">
        <div className="text-sm text-stone-700">{children}</div>
        {error && <Aviso tipo="error">{error}</Aviso>}
        <div className="flex justify-end gap-2">
          <Button variante="secundario" onClick={onCancelar} disabled={cargando}>
            Volver
          </Button>
          <Button variante={peligro ? 'peligro' : 'primario'} onClick={onConfirmar} cargando={cargando}>
            {textoConfirmar}
          </Button>
        </div>
      </div>
    </Modal>
  )
}
