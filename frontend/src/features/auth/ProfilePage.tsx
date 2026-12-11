import { PageHeader } from '@/components/common/PageHeader'
import { Card } from '@/components/ui/Card'
import { useAuth } from './AuthContext'
import { roleLabels } from '@/mocks/users'

export function ProfilePage() {
  const { user } = useAuth()
  if (!user) return null
  return (
    <>
      <PageHeader title="My profile" description="Demo account details." />
      <Card tone="accent" className="flex flex-col gap-5 p-6 sm:flex-row sm:items-center">
        <span className="gloss grid size-20 place-items-center rounded-2xl text-2xl font-bold text-white">{user.initials}</span>
        <dl className="grid gap-3 sm:grid-cols-3 sm:gap-8">
          <div><dt className="text-xs text-muted">Name</dt><dd className="font-semibold">{user.name}</dd></div>
          <div><dt className="text-xs text-muted">Role</dt><dd className="font-semibold">{roleLabels[user.role]}</dd></div>
          <div><dt className="text-xs text-muted">Email</dt><dd className="font-semibold">{user.email}</dd></div>
        </dl>
      </Card>
    </>
  )
}
