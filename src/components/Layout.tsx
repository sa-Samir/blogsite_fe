import { useState } from 'react'
import { Link, NavLink, Outlet, ScrollRestoration, useNavigate } from 'react-router'
import { authApi } from '../api/endpoints'
import { errorMessage, isApiError } from '../api/errors'
import { useAuth } from '../auth/context'
import { useQueryClient } from '@tanstack/react-query'
import { config } from '../config'
import { queryKeys } from '../api/queryKeys'
import { useToast } from './toastContext'
import { Logo } from './brand'
import { CONTAINER } from './layoutClasses'
import { buttonClass } from './buttonClass'
import { Button } from './ui'

const YEAR = new Date().getFullYear()
const TEMPLATE_URL =
  'https://www.figma.com/community/file/1319753406624336081/ai-blog-website-ui-template-dark-theme-produce-ui'

export function Layout() {
  return (
    <div className="flex min-h-dvh flex-col">
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:absolute focus:z-50 focus:m-2 focus:rounded-lg focus:bg-accent focus:p-2 focus:text-accent-fg"
      >
        Skip to content
      </a>
      <Header />
      <VerifyBanner />
      <main id="main" className={`${CONTAINER} flex-1 py-10 sm:py-14`}>
        <Outlet />
      </main>
      <Footer />
      <ScrollRestoration />
    </div>
  )
}

function Header() {
  const { status, user, logout } = useAuth()
  const navigate = useNavigate()
  const toast = useToast()

  const navClass = ({ isActive }: { isActive: boolean }) =>
    `rounded-lg px-3 py-1.5 text-sm font-medium transition-colors ${
      isActive ? 'bg-raised text-fg' : 'text-fg-muted hover:text-fg'
    }`

  const onLogout = async () => {
    await logout()
    toast.show('You have been logged out.', 'info')
    navigate('/')
  }

  return (
    <header className="sticky top-0 z-30 border-b border-line bg-sunken/85 backdrop-blur-md">
      <div className={`${CONTAINER} flex flex-wrap items-center gap-x-6 gap-y-2 py-3.5`}>
        <Logo />
        <nav aria-label="Main" className="flex items-center gap-1">
          <NavLink to="/" end className={navClass}>
            Home
          </NavLink>
          {status === 'authenticated' && (
            <NavLink to="/dashboard" className={navClass}>
              My posts
            </NavLink>
          )}
        </nav>
        <div className="ml-auto flex items-center gap-2">
          {status === 'authenticated' && user ? (
            <>
              <NavLink to="/settings" className={(state) => `${navClass(state)} hidden sm:inline-flex`} title="Account settings">
                {user.username}
              </NavLink>
              <Button variant="ghost" onClick={onLogout}>
                Log out
              </Button>
              <Link to="/new" className={buttonClass('primary')}>
                Write
              </Link>
            </>
          ) : status === 'loading' ? null : (
            <>
              <NavLink to="/login" className={navClass}>
                Log in
              </NavLink>
              <Link to="/register" className={buttonClass('primary')}>
                Sign up
              </Link>
            </>
          )}
        </div>
      </div>
    </header>
  )
}

function Footer() {
  const { status } = useAuth()
  const linkClass = 'text-sm text-fg-muted hover:text-fg'
  return (
    <footer className="mt-16 border-t border-line bg-sunken">
      <div className={`${CONTAINER} grid gap-10 py-12 sm:grid-cols-[2fr_1fr_1fr]`}>
        <div className="space-y-3">
          <Logo />
          <p className="max-w-sm text-sm text-fg-muted">
            Stories, notes and conversations from the {config.appName} community.
          </p>
        </div>
        <nav aria-label="Explore" className="space-y-3">
          <p className="text-sm font-medium text-fg">Explore</p>
          <ul className="space-y-2">
            <li>
              <Link to="/" className={linkClass}>
                Latest posts
              </Link>
            </li>
            <li>
              <Link to={status === 'authenticated' ? '/new' : '/register'} className={linkClass}>
                Start writing
              </Link>
            </li>
          </ul>
        </nav>
        <nav aria-label="Account" className="space-y-3">
          <p className="text-sm font-medium text-fg">Account</p>
          <ul className="space-y-2">
            {status === 'authenticated' ? (
              <>
                <li>
                  <Link to="/dashboard" className={linkClass}>
                    My posts
                  </Link>
                </li>
                <li>
                  <Link to="/settings" className={linkClass}>
                    Settings
                  </Link>
                </li>
              </>
            ) : (
              <>
                <li>
                  <Link to="/login" className={linkClass}>
                    Log in
                  </Link>
                </li>
                <li>
                  <Link to="/register" className={linkClass}>
                    Sign up
                  </Link>
                </li>
              </>
            )}
          </ul>
        </nav>
      </div>
      <div className="border-t border-line">
        <div className={`${CONTAINER} flex flex-wrap justify-between gap-2 py-5 text-xs text-fg-muted`}>
          <span>
            © {YEAR} {config.appName}
          </span>
          {/* CC BY 4.0 asks for credit to the template's authors. */}
          <span>
            Design based on{' '}
            <a href={TEMPLATE_URL} target="_blank" rel="noreferrer" className="underline hover:text-fg">
              FutureTech by Produce UI
            </a>{' '}
            (
            <a
              href="https://creativecommons.org/licenses/by/4.0/"
              target="_blank"
              rel="noreferrer license"
              className="underline hover:text-fg"
            >
              CC BY 4.0
            </a>
            )
          </span>
        </div>
      </div>
    </footer>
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
    <div className="border-b border-accent/30 bg-accent/10">
      <div className={`${CONTAINER} flex flex-wrap items-center gap-3 py-2.5 text-sm text-accent`}>
        <p className="flex-1">
          Please confirm your email address. We sent a link to <strong>{user.email}</strong>.
        </p>
        <Button variant="secondary" className="py-1" onClick={resend} loading={sending}>
          Resend link
        </Button>
        <button
          className="text-accent hover:text-accent-hover"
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
