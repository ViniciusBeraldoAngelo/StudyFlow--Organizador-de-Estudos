import { useId, useState, type InputHTMLAttributes } from 'react'

type TextFieldProps = Omit<InputHTMLAttributes<HTMLInputElement>, 'id'> & {
  label: string
  hint?: string
  error?: string
}

/**
 * Labelled input with its hint and error tied to it for screen readers (RNF05).
 * Password fields get a show/hide toggle, so people can check what they typed.
 */
export function TextField({ label, hint, error, type = 'text', className = '', ...props }: TextFieldProps) {
  const id = useId()
  const [revealed, setRevealed] = useState(false)
  const isPassword = type === 'password'
  const describedBy = [hint && `${id}-hint`, error && `${id}-error`].filter(Boolean).join(' ') || undefined

  return (
    <div className={`flex flex-col gap-1.5 ${className}`}>
      <label htmlFor={id} className="text-sm font-semibold text-slate-800">
        {label}
      </label>
      <div className="relative">
        <input
          {...props}
          id={id}
          type={isPassword && revealed ? 'text' : type}
          aria-invalid={error ? true : undefined}
          aria-describedby={describedBy}
          className={`h-12 w-full rounded-2xl border bg-white px-4 text-base text-slate-900 transition outline-none placeholder:text-slate-400 focus:ring-4 ${
            isPassword ? 'pr-24' : ''
          } ${
            error
              ? 'border-red-600 focus:border-red-600 focus:ring-red-600/15'
              : 'border-slate-300 focus:border-blue-600 focus:ring-blue-600/15'
          }`}
        />
        {isPassword && (
          <button
            type="button"
            onClick={() => setRevealed((value) => !value)}
            aria-pressed={revealed}
            className="absolute inset-y-1 right-1 rounded-xl px-3 text-sm font-semibold text-blue-700 transition hover:bg-blue-50 active:scale-95"
          >
            {revealed ? 'Ocultar' : 'Mostrar'}
          </button>
        )}
      </div>
      {hint && !error && (
        <p id={`${id}-hint`} className="text-sm text-slate-500">
          {hint}
        </p>
      )}
      {error && (
        <p id={`${id}-error`} className="animate-rise text-sm font-medium text-red-700">
          {error}
        </p>
      )}
    </div>
  )
}
