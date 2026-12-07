import { useState } from 'react'
import { Link, NavLink, Outlet, ScrollRestoration, useNavigate } from 'react-router'
import { authApi } from '../api/endpoints'
import { errorMessage, isApiError } from '../api/errors'
import { useAuth } from '../auth/context'
import { useQueryClient } from '@tanstack/react-query'
import { config } from '../config'
import { queryKeys } from '../api/queryKeys'
import { useToast } from './toastContext'
import { buttonClass } from './buttonClass'
import { Button } from './ui'

const YEAR = new Date().getFullYear()

export function Layout() {
  return (
    <div className="flex min-h-dvh flex-col">
      <a href="#main" className="sr-only focus:not-sr-only focus:absolute focus:m-2 focus:rounded focus:bg-white focus:p-2">
        Skip to content
      </a>
      <Header />
      <VerifyBanner />
      <main id="main" className="mx-auto w-full max-w-3xl flex-1 px-4 py-10 sm:px-6">
        <Outlet />
      </main>
      <footer className="border-t border-stone-200 py-6 text-center text-xs text-stone-500">
        {config.appName} · {YEAR}
      </footer>
      <ScrollRestoration />
    </div>
  )
}

function Header() {
  const { status, user, logout } = useAuth()
  const navigate = useNavigate()
  const toast = useToast()

  const navClass = ({ isActive }: { isActive: boolean }) =>
    `rounded-md px-2.5 py-1.5 text-sm font-medium ${isActive ? 'text-stone-900' : 'text-stone-600 hover:text-stone-900'}`

  const onLogout = async () => {
    await logout()
    toast.show('You have been logged out.', 'info')
    navigate('/')
  }

  return (
    <header className="border-b border-stone-200 bg-white/80 backdrop-blur">
      <div className="mx-auto flex max-w-3xl flex-wrap items-center gap-x-4 gap-y-2 px-4 py-3 sm:px-6">
        <Link to="/" className="text-lg font-bold tracking-tight">
          {config.appName}
        </Link>
        <nav aria-label="Main" className="ml-auto flex flex-wrap items-center gap-1">
          {status === 'authenticated' && user ? (
            <>
              <NavLink to="/dashboard" className={navClass}>
                My posts
              </NavLink>
              <NavLink to="/settings" className={navClass} title="Account settings">
                {user.username}
              </NavLink>
              <Button variant="ghost" onClick={onLogout}>
                Log out
              </Button>
              <Link to="/new" className={buttonClass('primary', 'ml-1')}>
                Write
              </Link>
            </>
          ) : status === 'loading' ? null : (
            <>
              <NavLink to="/login" className={navClass}>
                Log in
              </NavLink>
              <Link to="/register" className={buttonClass('primary', 'ml-1')}>
                Sign up
              </Link>
            </>
          )}
        </nav>
      </div>
    </header>
  )
}

const DISMISS_KEY = 'blog.verifyBannerDismissed'

function VerifyBanner() {
  const { user } = useAuth()
  const toast = useToast()
  const queryClient = useQueryClient()
  const [dismissed, setDismissed] = useState(() => sessionStorage.getItem(DISMISS_KEY) === '1')
  const [sending, setSending] = useState(false)

  if (!user || user.is_verified || dismissed) return null

  const resend = async () => {
    setSending(true)
    try {
      await authApi.resendVerification()
      toast.show(`We sent a new confirmation link to ${user.email}.`)
    } catch (err) {
      if (isApiError(err) && err.status === 409) {
        void queryClient.invalidateQueries({ queryKey: queryKeys.me })
      }
      toast.show(errorMessage(err), 'error')
    } finally {
      setSending(false)
    }
  }

  return (
    <div className="border-b border-amber-200 bg-amber-50">
      <div className="mx-auto flex max-w-3xl flex-wrap items-center gap-3 px-4 py-2.5 text-sm text-amber-900 sm:px-6">
        <p className="flex-1">
          Please confirm your email address. We sent a link to <strong>{user.email}</strong>.
        </p>
        <Button variant="secondary" className="py-1" onClick={resend} loading={sending}>
          Resend link
        </Button>
        <button
          className="text-amber-800 hover:text-amber-950"
          aria-label="Dismiss"
          onClick={() => {
            sessionStorage.setItem(DISMISS_KEY, '1')
            setDismissed(true)
          }}
        >
          ✕
        </button>
      </div>
    </div>
  )
}
