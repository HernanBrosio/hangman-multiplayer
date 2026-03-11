import type { InputHTMLAttributes } from 'react'

interface Props extends InputHTMLAttributes<HTMLInputElement> {
  label?: string
  error?: string
}

export default function Input({ label, error, className = '', ...props }: Props) {
  return (
    <div className="flex flex-col gap-1">
      {label && <label className="label">{label}</label>}
      <input
        {...props}
        className={`
          bg-slate-700 border rounded-xl px-4 py-2.5 text-sm text-slate-100
          placeholder-slate-500 outline-none transition-colors
          focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500
          ${error ? 'border-red-500' : 'border-slate-600'}
          ${className}
        `}
      />
      {error && <p className="text-xs text-red-400">{error}</p>}
    </div>
  )
}
