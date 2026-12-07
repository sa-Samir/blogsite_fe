import { QueryClientProvider, type QueryClient } from '@tanstack/react-query'
import type { ReactNode } from 'react'
import { AuthProvider } from './auth/AuthProvider'
import { SessionGate } from './components/SessionGate'
import { ToastProvider } from './components/Toast'

export function Providers({ client, children }: { client: QueryClient; children: ReactNode }) {
  return (
    <QueryClientProvider client={client}>
      <ToastProvider>
        <AuthProvider>
          <SessionGate>{children}</SessionGate>
        </AuthProvider>
      </ToastProvider>
    </QueryClientProvider>
  )
}
