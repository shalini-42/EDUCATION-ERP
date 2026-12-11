import { useEffect, useMemo, useState } from 'react'
import { GraduationCap } from 'lucide-react'
import { FilterDropdown, Toolbar } from '@/components/common/Controls'
import { useToast } from '@/components/common/Toast'
import { Button } from '@/components/ui/Button'
import { Card } from '@/components/ui/Card'
import { StatusBadge } from '@/components/ui/Badge'
import { FormField, SelectField } from '@/components/ui/Input'
import { ConfirmDialog } from '@/components/dialogs/ConfirmDialog'
import { DataTable, type Column } from '@/components/tables/DataTable'
import { statusesFor, tally } from '@/features/attendance/attendanceUtils'
import { computeResults } from '@/features/examinations/results'
import { useAttendance, useClassLookup, useExams, useGrading, useMarks, useSchoolSettings, useStudents } from '@/hooks/useSchoolData'

interface Row { id: string; name: string; klass: string; attendance: number | null; percent: number | null; failed: number | null; next?: string; eligible: boolean; reasons: string[] }

export function PromotionTab() {
  const toast = useToast()
  const { settings, update: updateSettings } = useSchoolSettings()
  const { records: students, update } = useStudents()
  const { records: sheets } = useAttendance(); const { records: marks } = useMarks(); const { records: exams } = useExams(); const { records: bands } = useGrading()
  const { classes, sectionLabel } = useClassLookup()
  const [rule, setRule] = useState({ att: '', pct: '', failed: '' })
  const [ruleError, setRuleError] = useState('')
  const [examId, setExamId] = useState('x1')
  const [classId, setClassId] = useState('')
  const [confirm, setConfirm] = useState(false)
  useEffect(() => setRule({ att: String(settings.promotion.minAttendance), pct: String(settings.promotion.minPercent), failed: String(settings.promotion.maxFailedSubjects) }), [settings])
  const exam = exams.find((e) => e.id === examId) ?? exams[0]

  const rows = useMemo<Row[]>(() => {
    const rules = settings.promotion
    return students.filter((s) => s.status === 'Active' && (!classId || s.classId === classId)).map((s) => {
      const cls = classes.find((c) => c.id === s.classId); const next = classes.find((c) => c.order === (cls?.order ?? 0) + 1)
      const t = tally(statusesFor(sheets.filter((x) => x.scopeId === s.sectionId), s.id))
      const res = exam ? computeResults(exam, [s], marks, bands)[0] : undefined
      const failed = res && exam ? res.subjects.filter((x) => x.marks < exam.passMarks).length : null
      const reasons: string[] = []
      if (!next) reasons.push('Final class')
      if (t.total === 0) reasons.push('No attendance data'); else if (t.percent < rules.minAttendance) reasons.push(`Attendance ${t.percent}% is below ${rules.minAttendance}%`)
      if (!res) reasons.push('No marks'); else { if (res.percent < rules.minPercent) reasons.push(`Score ${res.percent}% is below ${rules.minPercent}%`); if ((failed ?? 0) > rules.maxFailedSubjects) reasons.push(`${failed} subjects below pass mark`) }
      return { id: s.id, name: s.name, klass: sectionLabel(s.classId, s.sectionId), attendance: t.total ? t.percent : null, percent: res?.percent ?? null, failed, next: next?.name, eligible: reasons.length === 0, reasons }
    })
  }, [students, classId, classes, sheets, marks, exam, bands, settings.promotion, sectionLabel])

  const eligible = rows.filter((r) => r.eligible)
  const saveRule = () => {
    const a = Number(rule.att), p = Number(rule.pct), f = Number(rule.failed)
    if (![rule.att, rule.pct, rule.failed].every((v) => /^\d+$/.test(v)) || a > 100 || p > 100 || f > 10) return setRuleError('Use whole numbers: percentages up to 100 and failed subjects up to 10.')
    setRuleError(''); updateSettings.mutate({ id: settings.id, patch: { promotion: { minAttendance: a, minPercent: p, maxFailedSubjects: f } } }, { onSuccess: () => toast.success('Promotion rules saved') })
  }
  const promote = () => {
    eligible.forEach((r) => {
      const s = students.find((x) => x.id === r.id)!
      const cls = classes.find((c) => c.id === s.classId)!; const next = classes.find((c) => c.order === cls.order + 1)!
      const sameSection = next.sections.find((x) => x.name === (cls.sections.find((y) => y.id === s.sectionId)?.name ?? 'A')) ?? next.sections[0]
      update.mutate({ id: s.id, patch: { classId: next.id, sectionId: sameSection.id, academicHistory: [{ year: '2026-27', className: cls.name, result: `${r.percent}%, Promoted` }, ...s.academicHistory] } })
    })
    toast.success(`${eligible.length} students promoted`); setConfirm(false)
  }
  const columns: Column<Row>[] = [
    { key: 'n', header: 'Student', sortValue: (r) => r.name, render: (r) => <div><p className="font-semibold">{r.name}</p><p className="text-xs text-muted">{r.klass}{r.next ? ` → ${r.next}` : ''}</p></div> },
    { key: 'a', header: 'Attendance', sortValue: (r) => r.attendance ?? -1, render: (r) => (r.attendance === null ? '—' : `${r.attendance}%`) },
    { key: 'p', header: 'Score', sortValue: (r) => r.percent ?? -1, render: (r) => (r.percent === null ? '—' : `${r.percent}%`) },
    { key: 'f', header: 'Below pass', render: (r) => r.failed ?? '—' },
    { key: 'd', header: 'Decision', sortValue: (r) => Number(r.eligible), render: (r) => r.eligible ? <StatusBadge tone="success">Eligible</StatusBadge> : <div><StatusBadge tone="warning">Needs review</StatusBadge><p className="mt-1 text-xs text-muted">{r.reasons.join('. ')}</p></div> },
  ]
  return (
    <div className="space-y-4">
      <Card tone="accent" className="p-5">
        <h2 className="font-bold">Promotion rules</h2><p className="text-xs text-muted">A student is eligible when every rule is met. Anyone else is flagged for the class teacher to review.</p>
        <div className="mt-4 grid gap-4 sm:grid-cols-3"><FormField label="Minimum attendance (%)" inputMode="numeric" value={rule.att} onChange={(e) => setRule({ ...rule, att: e.target.value })} /><FormField label="Minimum overall score (%)" inputMode="numeric" value={rule.pct} onChange={(e) => setRule({ ...rule, pct: e.target.value })} /><FormField label="Subjects allowed below pass mark" inputMode="numeric" value={rule.failed} onChange={(e) => setRule({ ...rule, failed: e.target.value })} /></div>
        {ruleError && <p role="alert" className="mt-3 text-sm font-medium text-danger-ink">{ruleError}</p>}
        <div className="mt-4 flex justify-end"><Button onClick={saveRule}>Save rules</Button></div>
      </Card>
      <Card>
        <Toolbar>
          <div className="w-56"><SelectField label="Marks from" value={exam?.id ?? ''} onChange={(e) => setExamId(e.target.value)} options={exams.map((e) => ({ value: e.id, label: e.name }))} /></div>
          <div className="self-end"><FilterDropdown label="Class" value={classId} onChange={setClassId} options={classes.map((c) => ({ value: c.id, label: c.name }))} /></div>
          <p className="self-end text-sm text-muted">{eligible.length} of {rows.length} eligible</p>
          <Button className="ml-auto self-end" disabled={eligible.length === 0} onClick={() => setConfirm(true)}><GraduationCap className="size-4" /> Promote eligible ({eligible.length})</Button>
        </Toolbar>
        <DataTable caption="Promotion eligibility" rows={rows} columns={columns} pageSize={10} emptyTitle="No students in this selection" />
      </Card>
      <ConfirmDialog open={confirm} title={`Promote ${eligible.length} students?`} message="Each student moves to the next class, keeping the same section letter where it exists, and the result is added to their academic history." confirmLabel="Promote" onCancel={() => setConfirm(false)} onConfirm={promote} />
    </div>
  )
}
