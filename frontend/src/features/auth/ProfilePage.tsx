import { Link } from 'react-router-dom'
import { navByRole } from '@/lib/navigation'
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
      <Card tone="primary" className="flex flex-col gap-5 p-6 sm:flex-row sm:items-center">
        <span className="gloss grid size-20 shrink-0 place-items-center rounded-2xl text-2xl font-bold text-white">{user.initials}</span>
        <div className="min-w-0">
          <h2 className="text-xl font-extrabold text-royal-deep">{user.name}</h2>
          <p className="text-sm text-muted">{roleLabels[user.role]}</p>
        </div>
      </Card>
      <dl className="grid gap-4 sm:grid-cols-3">
        {([['Name', user.name, 'tone-blue'], ['Role', roleLabels[user.role], 'tone-purple'], ['Email', user.email, 'tone-green']] as const).map(([label, value, toneName]) => (
          <div key={label} className={`surface p-4 ${toneName}`}><dt className="text-xs text-muted">{label}</dt><dd className="mt-1 break-words font-bold">{value}</dd></div>
        ))}
      </dl>
      <Card tone="purple" className="p-5">
        <h2 className="text-base font-bold">Pages you can open</h2>
        <ul className="mt-3 flex flex-wrap gap-2">
          {navByRole[user.role].flatMap((g) => g.items).filter((i) => i.to).map(({ label, to, icon: Icon }) => (
            <li key={label}><Link to={to!} className="flex items-center gap-2 rounded-xl bg-ice px-3 py-2 text-sm font-semibold text-royal-ink hover:shadow-card"><Icon className="size-4" aria-hidden />{label}</Link></li>
          ))}
        </ul>
      </Card>
    </>
  )
}
