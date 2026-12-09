import { useQueryClient } from '@tanstack/react-query'
import { useState } from 'react'
import { useNavigate } from 'react-router'
import { authApi } from '../api/endpoints'
import { errorMessage, isApiError } from '../api/errors'
import { queryKeys } from '../api/queryKeys'
import { useAuth } from '../auth/context'
import { ConfirmDialog } from '../components/ConfirmDialog'
import { useToast } from '../components/toastContext'
import { Badge, Button } from '../components/ui'
import { formatDate } from '../lib/date'
import { useDocumentTitle } from '../lib/useDocumentTitle'

export function SettingsPage() {
  useDocumentTitle('Settings')
  const { user, logoutEverywhere } = useAuth()
  const toast = useToast()
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const [sending, setSending] = useState(false)
  const [confirmAll, setConfirmAll] = useState(false)
  const [endingAll, setEndingAll] = useState(false)

  if (!user) return null

  const resend = async () => {
    setSending(true)
    try {
      await authApi.resendVerification()
      toast.show(`We sent a new confirmation link to ${user.email}.`)
    } catch (err) {
      if (isApiError(err) && err.status === 409) void queryClient.invalidateQueries({ queryKey: queryKeys.me })
      toast.show(errorMessage(err), 'error')
    } finally {
      setSending(false)
    }
  }

  const endAll = async () => {
    setEndingAll(true)
    try {
      await logoutEverywhere()
      toast.show('You have been logged out on all devices.', 'info')
      navigate('/')
    } catch (err) {
      toast.show(errorMessage(err), 'error')
      setEndingAll(false)
      setConfirmAll(false)
    }
  }

  return (
    <div className="mx-auto max-w-3xl">
      <h1 className="text-4xl font-semibold tracking-tight">Settings</h1>

      <section className="mt-8 rounded-2xl border border-line bg-surface">
        <h2 className="border-b border-line px-5 py-3 font-semibold">Account</h2>
        <dl className="divide-y divide-line text-sm">
          <Row label="Username">{user.username}</Row>
          <Row label="Email">
            <span className="flex flex-wrap items-center gap-2">
              {user.email}
              {user.is_verified ? <Badge tone="green">Confirmed</Badge> : <Badge tone="amber">Not confirmed</Badge>}
            </span>
            {!user.is_verified && (
              <Button variant="secondary" className="mt-3 py-1" onClick={resend} loading={sending}>
                Resend confirmation email
              </Button>
            )}
          </Row>
          <Row label="Member since">{formatDate(user.created_at)}</Row>
        </dl>
      </section>

      <section className="mt-8 rounded-2xl border border-line bg-surface p-5">
        <h2 className="font-semibold">Sessions</h2>
        <p className="mt-1 text-sm text-fg-muted">
          Log out on every device and browser where you're signed in, including this one.
        </p>
        <Button variant="danger" className="mt-4" onClick={() => setConfirmAll(true)}>
          Log out everywhere
        </Button>
      </section>

      <ConfirmDialog
        open={confirmAll}
        title="Log out everywhere?"
        confirmLabel="Log out everywhere"
        danger
        loading={endingAll}
        onConfirm={endAll}
        onCancel={() => setConfirmAll(false)}
      >
        You will need to log in again on every device.
      </ConfirmDialog>
    </div>
  )
}

function Row({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="grid gap-1 px-5 py-3 sm:grid-cols-3">
      <dt className="text-fg-muted">{label}</dt>
      <dd className="sm:col-span-2">{children}</dd>
    </div>
  )
}
