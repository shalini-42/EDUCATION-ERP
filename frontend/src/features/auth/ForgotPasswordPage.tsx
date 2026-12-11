import { useState } from 'react'
import { Link } from 'react-router-dom'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { MailCheck } from 'lucide-react'
import { Button } from '@/components/ui/Button'
import { FormField } from '@/components/ui/Input'
import { forgotSchema, type ForgotValues } from '@/validations/auth'
import { AuthLayout } from './AuthLayout'

export function ForgotPasswordPage() {
  const [sent, setSent] = useState(false)
  const { register, handleSubmit, formState: { errors } } = useForm<ForgotValues>({ resolver: zodResolver(forgotSchema) })
  return (
    <AuthLayout>
      {sent ? (
        <div className="text-center">
          <span className="gloss mx-auto grid size-14 place-items-center rounded-2xl text-white"><MailCheck className="size-6" /></span>
          <h2 className="mt-5 text-2xl font-extrabold text-royal-deep">Check your email</h2>
          <p className="mt-2 text-sm text-muted">This is a demo, so no email was sent. In the real product you would receive a reset link here.</p>
          <Link to="/reset-password" className="mt-6 inline-block text-sm font-semibold text-royal-ink hover:underline">Preview the reset screen</Link>
        </div>
      ) : (
        <>
          <h1 className="text-2xl font-extrabold tracking-tight text-royal-deep">Reset your password</h1>
          <p className="mt-1 text-sm text-muted">Enter your account email and we will send a reset link. Demo only: no email is sent.</p>
          <form onSubmit={handleSubmit(() => setSent(true))} noValidate className="mt-6 space-y-5">
            <FormField label="Email" type="email" autoComplete="email" error={errors.email?.message} {...register('email')} />
            <Button type="submit" size="lg" className="w-full">Send reset link</Button>
          </form>
          <Link to="/login" className="mt-5 inline-block text-sm font-semibold text-royal-ink hover:underline">Back to sign in</Link>
        </>
      )}
    </AuthLayout>
  )
}
