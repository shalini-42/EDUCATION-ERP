
import { useState, type FormEvent } from 'react'
import { Link } from 'react-router-dom'
import { Eye, EyeOff, CheckCircle2 } from 'lucide-react'
import { AuthLayout } from './AuthLayout'

export function SignupPage() {
  const [showPassword, setShowPassword] = useState(false)
  const [showConfirmPassword, setShowConfirmPassword] = useState(false)
  const [message, setMessage] = useState('')
  const [form, setForm] = useState({
    institutionName: '',
    institutionType: 'School',
    adminName: '',
    email: '',
    phone: '',
    password: '',
    confirmPassword: '',
    acceptedTerms: false,
  })

  function updateField(
    field: keyof typeof form,
    value: string | boolean,
  ) {
    setForm((previous) => ({ ...previous, [field]: value }))
    setMessage('')
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()

    if (form.password.length < 8) {
      setMessage('Password must contain at least 8 characters.')
      return
    }

    if (form.password !== form.confirmPassword) {
      setMessage('Passwords do not match.')
      return
    }

    if (!form.acceptedTerms) {
      setMessage('Please accept the Terms and Conditions.')
      return
    }

    setMessage(
      'Your form is valid! This is a frontend demo. No account has been created yet.',
    )
  }

  const inputClass =
    'w-full rounded-xl border border-line bg-white px-4 py-3 text-sm text-ink outline-none transition placeholder:text-muted/70 focus:border-royal focus:ring-4 focus:ring-royal/10'

  return (
    <AuthLayout wide>
      <div className="mb-6">
        <div className="mb-3 inline-flex items-center rounded-full border border-royal/15 bg-sky-soft px-3 py-1 text-xs font-bold text-royal-ink">
          EDUCORE ERP · Institution Registration
        </div>

        <h2 className="text-2xl font-extrabold tracking-tight text-royal-deep">
          Create your institution account
        </h2>

        <p className="mt-2 text-sm leading-relaxed text-muted">
          Register your school or college and get started with smarter
          institutional management.
        </p>
      </div>

      <form onSubmit={handleSubmit} className="space-y-5" noValidate>
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-1.5 sm:col-span-2">
            <label className="text-sm font-semibold text-ink">
              Institution name
            </label>
            <input
              className={inputClass}
              placeholder="Enter school or college name"
              value={form.institutionName}
              onChange={(event) =>
                updateField('institutionName', event.target.value)
              }
              required
            />
          </div>

          <div className="space-y-1.5">
            <label className="text-sm font-semibold text-ink">
              Institution type
            </label>
            <select
              className={inputClass}
              value={form.institutionType}
              onChange={(event) =>
                updateField('institutionType', event.target.value)
              }
            >
              <option>School</option>
              <option>College</option>
            </select>
          </div>

          <div className="space-y-1.5">
            <label className="text-sm font-semibold text-ink">
              Administrator name
            </label>
            <input
              className={inputClass}
              placeholder="Enter full name"
              value={form.adminName}
              onChange={(event) =>
                updateField('adminName', event.target.value)
              }
              required
            />
          </div>

          <div className="space-y-1.5">
            <label className="text-sm font-semibold text-ink">
              Email address
            </label>
            <input
              className={inputClass}
              type="email"
              autoComplete="email"
              placeholder="admin@institution.com"
              value={form.email}
              onChange={(event) => updateField('email', event.target.value)}
              required
            />
          </div>

          <div className="space-y-1.5">
            <label className="text-sm font-semibold text-ink">
              Phone number
            </label>
            <input
              className={inputClass}
              type="tel"
              autoComplete="tel"
              placeholder="Enter phone number"
              value={form.phone}
              onChange={(event) => updateField('phone', event.target.value)}
              required
            />
          </div>

          <div className="space-y-1.5">
            <label className="text-sm font-semibold text-ink">
              Password
            </label>
            <div className="relative">
              <input
                className={`${inputClass} pr-12`}
                type={showPassword ? 'text' : 'password'}
                autoComplete="new-password"
                placeholder="Minimum 8 characters"
                value={form.password}
                onChange={(event) =>
                  updateField('password', event.target.value)
                }
                required
                minLength={8}
              />
              <button
                type="button"
                onClick={() => setShowPassword((value) => !value)}
                aria-label={showPassword ? 'Hide password' : 'Show password'}
                className="absolute right-3 top-1/2 -translate-y-1/2 rounded-md p-1 text-muted hover:bg-sky-soft hover:text-royal-ink"
              >
                {showPassword ? (
                  <EyeOff className="size-5" />
                ) : (
                  <Eye className="size-5" />
                )}
              </button>
            </div>
          </div>

          <div className="space-y-1.5">
            <label className="text-sm font-semibold text-ink">
              Confirm password
            </label>
            <div className="relative">
              <input
                className={`${inputClass} pr-12`}
                type={showConfirmPassword ? 'text' : 'password'}
                autoComplete="new-password"
                placeholder="Re-enter password"
                value={form.confirmPassword}
                onChange={(event) =>
                  updateField('confirmPassword', event.target.value)
                }
                required
              />
              <button
                type="button"
                onClick={() =>
                  setShowConfirmPassword((value) => !value)
                }
                aria-label={
                  showConfirmPassword ? 'Hide password' : 'Show password'
                }
                className="absolute right-3 top-1/2 -translate-y-1/2 rounded-md p-1 text-muted hover:bg-sky-soft hover:text-royal-ink"
              >
                {showConfirmPassword ? (
                  <EyeOff className="size-5" />
                ) : (
                  <Eye className="size-5" />
                )}
              </button>
            </div>
          </div>
        </div>

        <label className="flex items-start gap-3 text-sm text-muted">
          <input
            type="checkbox"
            checked={form.acceptedTerms}
            onChange={(event) =>
              updateField('acceptedTerms', event.target.checked)
            }
            className="mt-1 size-4 accent-royal"
          />
          <span>
            I agree to the Terms and Conditions and Privacy Policy.
          </span>
        </label>

        {message && (
          <div
            role="status"
            className={`rounded-xl border p-3 text-sm ${
              message.startsWith('Your form is valid')
                ? 'border-success/20 bg-success/5 text-success-ink'
                : 'border-danger/20 bg-danger/5 text-danger-ink'
            }`}
          >
            {message.startsWith('Your form is valid') && (
              <CheckCircle2 className="mr-2 inline size-4" />
            )}
            {message}
          </div>
        )}

        <button
          type="submit"
          className="gloss w-full rounded-xl px-5 py-3.5 text-sm font-bold text-white shadow-glow transition hover:-translate-y-0.5"
        >
          Create institution account
        </button>
      </form>

      <p className="mt-6 text-center text-sm text-muted">
        Already have an account?{' '}
        <Link to="/login" className="font-bold text-royal-ink hover:underline">
          Sign in
        </Link>
      </p>

      <p className="mt-4 text-center text-xs leading-relaxed text-muted">
        Demo registration only. Your information is not saved or sent to a
        server.
      </p>
    </AuthLayout>
  )
}
