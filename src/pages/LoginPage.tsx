import { zodResolver } from '@hookform/resolvers/zod'
import { useForm } from 'react-hook-form'
import { Link, useSearchParams } from 'react-router'
import { useAuth } from '../auth/context'
import { Alert, Button, TextField } from '../components/ui'
import { applyServerError, loginSchema, type LoginValues } from '../lib/forms'
import { useDocumentTitle } from '../lib/useDocumentTitle'

export function LoginPage() {
  useDocumentTitle('Log in')
  const { login } = useAuth()
  const [params] = useSearchParams()
  const next = params.get('next')
  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<LoginValues>({ resolver: zodResolver(loginSchema), defaultValues: { username: '', password: '' } })

  // On success the route guard sends the user on to ?next= (see RedirectIfAuthenticated).
  const onSubmit = handleSubmit(async ({ username, password }) => {
    try {
      await login(username.trim(), password)
    } catch (err) {
      applyServerError(err, setError, ['username', 'password'])
    }
  })

  return (
    <AuthCard title="Log in" subtitle={next ? 'Log in to continue.' : 'Welcome back.'}>
      <form onSubmit={onSubmit} noValidate className="space-y-4">
        {errors.root?.server && <Alert>{errors.root.server.message}</Alert>}
        <TextField
          label="Username or email"
          autoComplete="username"
          autoFocus
          error={errors.username?.message}
          {...register('username')}
        />
        <TextField
          label="Password"
          type="password"
          autoComplete="current-password"
          error={errors.password?.message}
          {...register('password')}
        />
        <Button type="submit" className="w-full" loading={isSubmitting}>
          Log in
        </Button>
      </form>
      <p className="mt-6 text-center text-sm text-stone-600">
        No account yet?{' '}
        <Link to={next ? `/register?next=${encodeURIComponent(next)}` : '/register'} className="font-medium underline">
          Sign up
        </Link>
      </p>
    </AuthCard>
  )
}

export function AuthCard({ title, subtitle, children }: { title: string; subtitle?: string; children: React.ReactNode }) {
  return (
    <div className="mx-auto max-w-sm">
      <h1 className="text-2xl font-bold tracking-tight">{title}</h1>
      {subtitle && <p className="mt-1 text-stone-600">{subtitle}</p>}
      <div className="mt-6 rounded-lg border border-stone-200 bg-white p-6 shadow-xs">{children}</div>
    </div>
  )
}
