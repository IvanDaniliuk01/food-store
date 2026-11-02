import { useId, type InputHTMLAttributes } from 'react'

interface CheckboxProps extends Omit<InputHTMLAttributes<HTMLInputElement>, 'type'> {
  label: string
  ayuda?: string
}

export function Checkbox({ label, ayuda, id, ...props }: CheckboxProps) {
  const generado = useId()
  const checkId = id ?? generado
  return (
    <div className="flex items-start gap-2">
      <input id={checkId} type="checkbox" className="mt-0.5 size-4 rounded border-stone-300 accent-marca-600" {...props} />
      <label htmlFor={checkId} className="text-sm">
        <span className="font-medium text-stone-800">{label}</span>
        {ayuda && <span className="block text-xs text-stone-500">{ayuda}</span>}
      </label>
    </div>
  )
}
