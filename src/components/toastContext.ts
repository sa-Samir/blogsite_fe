import { createContext, use } from 'react'

export type Toast = { id: number; message: string; kind: 'success' | 'error' | 'info' }
export type ToastApi = { show: (message: string, kind?: Toast['kind']) => void }

export const ToastContext = createContext<ToastApi | null>(null)

export function useToast(): ToastApi {
  const ctx = use(ToastContext)
  if (!ctx) throw new Error('useToast must be used inside <ToastProvider>')
  return ctx
}
