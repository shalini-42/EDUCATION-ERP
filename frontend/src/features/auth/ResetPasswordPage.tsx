import { useState } from 'react'
import { Link } from 'react-router-dom'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { Button } from '@/components/ui/Button'
import { FormField } from '@/components/ui/Input'
import { resetSchema, type ResetValues } from '@/validations/auth'
import { AuthLayout } from './AuthLayout'

export function ResetPasswordPage() {
  const [done, setDone] = useState(false)
  const { register, handleSubmit, formState: { errors } } = useForm<ResetValues>({ resolver: zodResolver(resetSchema) })
  return (
    <AuthLayout>
      <h1 className="text-2xl font-extrabold tracking-tight text-royal-deep">{done ? 'Password updated' : 'Choose a new password'}</h1>
      {done ? (
        <>
          <p className="mt-2 text-sm text-muted">Demo only: no password was changed.</p>
          <Link to="/login"><Button size="lg" className="mt-6 w-full">Back to sign in</Button></Link>
        </>
      ) : (
        <form onSubmit={handleSubmit(() => setDone(true))} noValidate className="mt-6 space-y-5">
          <FormField label="New password" type="password" autoComplete="new-password" error={errors.password?.message} {...register('password')} />
          <FormField label="Confirm password" type="password" autoComplete="new-password" error={errors.confirm?.message} {...register('confirm')} />
          <Button type="submit" size="lg" className="w-full">Update password</Button>
        </form>
      )}
    </AuthLayout>
  )
}
