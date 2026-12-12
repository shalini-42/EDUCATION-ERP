
import { useState } from 'react'
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { Eye, EyeOff } from 'lucide-react'
import { Button } from '@/components/ui/Button'
import { FormField } from '@/components/ui/Input'
import { StatusBadge } from '@/components/ui/Badge'
import { cn } from '@/lib/utils'
import { demoUsers, roleBlurbs, roleLabels } from '@/mocks/users'
import { loginSchema, type LoginValues } from '@/validations/auth'
import type { Role } from '@/types/roles'
import { AuthLayout } from './AuthLayout'
import { useAuth } from './AuthContext'

export function LoginPage() {
  const { user, signInAs } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()

  const [role, setRole] = useState<Role>('institution_admin')
  const [showPassword, setShowPassword] = useState(false)

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<LoginValues>({
    resolver: zodResolver(loginSchema),
    defaultValues: {
      email: demoUsers.institution_admin.email,
      password: 'demo1234',
    },
  })

  if (user) return <Navigate to="/dashboard" replace />

  const onSubmit = () => {
    signInAs(role)

    const from = (location.state as { from?: string } | null)?.from

    navigate(
      from && from !== '/login' ? from : '/dashboard',
      { replace: true },
    )
  }

  const passwordRegister = register('password')

  return (
    <AuthLayout wide>
      <div className="flex items-center gap-3">
        <h1 className="text-2xl font-extrabold tracking-tight text-royal-deep">
          Sign in to EDUCORE
        </h1>

        <StatusBadge tone="warning">Demo</StatusBadge>
      </div>

      <p className="mt-1 text-sm text-muted">
        Demo sign-in for exploring the product. Any email and a 6+ character
        password work, and nothing is verified or sent to a server.
      </p>

      <form
        onSubmit={handleSubmit(onSubmit)}
        noValidate
        className="mt-6 space-y-5"
      >
        <fieldset>
          <legend className="mb-2 text-sm font-semibold">
            Sign in as
          </legend>

          <div className="grid gap-2 sm:grid-cols-3">
            {(Object.keys(roleLabels) as Role[]).map((r) => (
              <label
                key={r}
                className={cn(
                  'cursor-pointer rounded-xl border p-3 transition-all has-[:focus-visible]:ring-4 has-[:focus-visible]:ring-royal-bright/20',
                  role === r
                    ? 'border-royal bg-sky-soft shadow-card'
                    : 'border-line bg-white hover:border-royal-bright/50',
                )}
              >
                <input
                  type="radio"
                  name="role"
                  value={r}
                  checked={role === r}
                  onChange={() => setRole(r)}
                  className="sr-only"
                />

                <span className="block text-sm font-bold text-ink">
                  {roleLabels[r]}
                </span>

                <span className="mt-0.5 block text-xs leading-snug text-muted">
                  {roleBlurbs[r]}
                </span>
              </label>
            ))}
          </div>
        </fieldset>

        <div className="grid gap-4 sm:grid-cols-2">
          <FormField
            label="Email"
            type="email"
            autoComplete="email"
            error={errors.email?.message}
            {...register('email')}
          />

          <div className="space-y-1.5">
            <label
              htmlFor="login-password"
              className="block text-sm font-semibold text-ink"
            >
              Password
            </label>

            <div className="relative">
              <input
                id="login-password"
                type={showPassword ? 'text' : 'password'}
                autoComplete="current-password"
                placeholder="Enter your password"
                {...passwordRegister}
                className="w-full rounded-xl border border-line bg-white px-4 py-3 pr-12 text-sm text-ink outline-none transition-all placeholder:text-muted/70 focus:border-royal focus:ring-4 focus:ring-royal/10"
              />

              <button
                type="button"
                onClick={() => setShowPassword((previous) => !previous)}
                aria-label={showPassword ? 'Hide password' : 'Show password'}
                aria-pressed={showPassword}
                className="absolute right-3 top-1/2 -translate-y-1/2 rounded-md p-1 text-muted transition-colors hover:bg-sky-soft hover:text-royal-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-royal"
              >
                {showPassword ? (
                  <EyeOff className="size-5" />
                ) : (
                  <Eye className="size-5" />
                )}
              </button>
            </div>

            {errors.password?.message && (
              <p className="text-xs font-medium text-danger" role="alert">
                {errors.password.message}
              </p>
            )}
          </div>
        </div>

        <div className="flex items-center justify-between">
          <Link
            to="/forgot-password"
            className="text-sm font-semibold text-royal-ink hover:underline"
          >
            Forgot password?
          </Link>
        </div>

        <Button type="submit" size="lg" className="w-full">
          Sign in as {roleLabels[role]}
        </Button>
      </form>
    </AuthLayout>
  )
}
