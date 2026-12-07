import { Logo } from '@/components/common/Logo'
import { useSchoolSettings } from '@/hooks/useSchoolData'

/** School name and logo for printed documents. Falls back to the EDUCORE mark when no logo is uploaded. */
export function SchoolLetterhead({ subtitle, level = 'h1', subtitleClass = 'text-sm text-muted' }: { subtitle: string; level?: 'h1' | 'h2'; subtitleClass?: string }) {
  const { settings } = useSchoolSettings()
  const Tag = level
  return (
    <div className="flex flex-col items-center gap-1 text-center">
      {settings.logo ? <img src={settings.logo} alt={`${settings.name} logo`} className="size-14 rounded-xl object-contain" /> : <Logo />}
      <Tag className="mt-2 text-xl font-extrabold text-royal-deep">{settings.name}</Tag>
      <p className={subtitleClass}>{subtitle}</p>
    </div>
  )
}
