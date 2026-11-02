import { useId, type InputHTMLAttributes, type ReactNode, type SelectHTMLAttributes, type TextareaHTMLAttributes } from 'react'

const BASE =
  'block w-full rounded-lg border bg-white px-3 py-2 text-sm text-stone-900 shadow-xs outline-none transition focus:ring-2 disabled:bg-stone-100'

function clases(error?: string): string {
  return `${BASE} ${error ? 'border-red-400 focus:ring-red-200' : 'border-stone-300 focus:border-marca-500 focus:ring-marca-100'}`
}

interface CampoProps {
  label: string
  error?: string
  ayuda?: string
  id: string
  children: ReactNode
}

function Campo({ label, error, ayuda, id, children }: CampoProps) {
  return (
    <div className="space-y-1">
      <label htmlFor={id} className="block text-sm font-medium text-stone-700">
        {label}
      </label>
      {children}
      {error ? (
        <p id={`${id}-error`} className="text-xs text-red-600" role="alert">
          {error}
        </p>
      ) : (
        ayuda && <p className="text-xs text-stone-500">{ayuda}</p>
      )}
    </div>
  )
}

interface InputProps extends InputHTMLAttributes<HTMLInputElement> {
  label: string
  error?: string
  ayuda?: string
}

export function Input({ label, error, ayuda, id, className = '', ...props }: InputProps) {
  const generado = useId()
  const inputId = id ?? generado
  return (
    <Campo label={label} error={error} ayuda={ayuda} id={inputId}>
      <input
        id={inputId}
        aria-invalid={error ? true : undefined}
        aria-describedby={error ? `${inputId}-error` : undefined}
        className={`${clases(error)} ${className}`}
        {...props}
      />
    </Campo>
  )
}

interface SelectProps extends SelectHTMLAttributes<HTMLSelectElement> {
  label: string
  error?: string
}

export function Select({ label, error, id, className = '', children, ...props }: SelectProps) {
  const generado = useId()
  const selectId = id ?? generado
  return (
    <Campo label={label} error={error} id={selectId}>
      <select id={selectId} aria-invalid={error ? true : undefined} className={`${clases(error)} ${className}`} {...props}>
        {children}
      </select>
    </Campo>
  )
}

interface TextareaProps extends TextareaHTMLAttributes<HTMLTextAreaElement> {
  label: string
  error?: string
}

export function Textarea({ label, error, id, className = '', ...props }: TextareaProps) {
  const generado = useId()
  const areaId = id ?? generado
  return (
    <Campo label={label} error={error} id={areaId}>
      <textarea id={areaId} aria-invalid={error ? true : undefined} className={`${clases(error)} ${className}`} rows={3} {...props} />
    </Campo>
  )
}
