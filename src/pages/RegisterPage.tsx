import { zodResolver } from '@hookform/resolvers/zod'
import { useForm } from 'react-hook-form'
import { Link, useSearchParams } from 'react-router'
import { authApi } from '../api/endpoints'
import { useAuth } from '../auth/context'
import { useToast } from '../components/toastContext'
import { Alert, Button, TextField } from '../components/ui'
import { applyServerError, registerSchema, type RegisterValues } from '../lib/forms'
import { useDocumentTitle } from '../lib/useDocumentTitle'
import { AuthCard } from './LoginPage'

export function RegisterPage() {
  useDocumentTitle('Sign up')
  const { login } = useAuth()
  const toast = useToast()
  const [params] = useSearchParams()
  const next = params.get('next')
  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<RegisterValues>({
    resolver: zodResolver(registerSchema),
    defaultValues: { username: '', email: '', password: '' },
  })

  const onSubmit = handleSubmit(async (values) => {
    try {
      await authApi.register(values)
    } catch (err) {
      applyServerError(err, setError, ['username', 'email', 'password'])
      return
    }
    toast.show(`Welcome! We sent a confirmation link to ${values.email}.`)
    try {
      // Log straight in; the route guard then moves on to ?next= or home.
      await login(values.username, values.password)
    } catch {
      toast.show('Your account was created. Please log in.', 'info')
    }
  })

  return (
    <AuthCard title="Create an account" subtitle="Start writing in under a minute.">
      <form onSubmit={onSubmit} noValidate className="space-y-4">
        {errors.root?.server && <Alert>{errors.root.server.message}</Alert>}
        <TextField
          label="Username"
          autoComplete="username"
          autoFocus
          hint="3–50 characters: letters, digits and underscores."
          error={errors.username?.message}
          {...register('username')}
        />
        <TextField label="Email" type="email" autoComplete="email" error={errors.email?.message} {...register('email')} />
        <TextField
          label="Password"
          type="password"
          autoComplete="new-password"
          hint="At least 8 characters."
          error={errors.password?.message}
          {...register('password')}
        />
        <Button type="submit" className="w-full" loading={isSubmitting}>
          Create account
        </Button>
      </form>
      <p className="mt-6 text-center text-sm text-stone-600">
        Already have an account?{' '}
        <Link to={next ? `/login?next=${encodeURIComponent(next)}` : '/login'} className="font-medium underline">
          Log in
        </Link>
      </p>
    </AuthCard>
  )
}
