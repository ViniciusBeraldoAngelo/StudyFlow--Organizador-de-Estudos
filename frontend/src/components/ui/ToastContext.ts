import { createContext, useContext } from 'react'

export type ToastOptions = {
  message: string
  /** Optional action, such as "Desfazer" (Nielsen 3: user control and freedom). */
  action?: { label: string; onClick: () => void }
}

export const ToastContext = createContext<((toast: ToastOptions) => void) | null>(null)

/** Shows a short message at the bottom of the screen. */
export function useToast() {
  const show = useContext(ToastContext)
  if (!show) throw new Error('useToast must be used inside <ToastProvider>')
  return show
}
