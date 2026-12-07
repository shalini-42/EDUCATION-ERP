import { format, parseISO } from 'date-fns'
import { SchoolLetterhead } from '@/components/common/SchoolLetterhead'
import type { CertificateText } from '@/lib/certificates'

export function CertificateSheet({ text, certNo, issuedOn, issuedBy }: { text: CertificateText; certNo: string; issuedOn: string; issuedBy: string }) {
  return (
    <div className="mx-auto w-full max-w-3xl rounded-2xl border-4 border-double border-royal/40 bg-white p-8 sm:p-12 print:max-w-none print:border-royal/60">
      <SchoolLetterhead level="h2" subtitle="Sample certificate generated in a demo environment" subtitleClass="text-xs text-muted" />
      <h1 className="mt-8 text-center text-2xl font-extrabold uppercase tracking-wide text-royal-deep underline decoration-royal-bright/50 underline-offset-8">{text.title}</h1>
      <div className="mt-2 flex justify-between text-xs text-muted"><span>No. {certNo}</span><span>Date: {(() => { try { return format(parseISO(issuedOn), 'dd MMM yyyy') } catch { return issuedOn } })()}</span></div>
      <div className="mt-8 space-y-4 text-[15px] leading-7">{text.paragraphs.map((p, i) => <p key={i}>{p}</p>)}</div>
      {text.details && <dl className="mt-5 grid gap-x-8 gap-y-2 rounded-xl bg-ice p-4 text-sm sm:grid-cols-2">{text.details.map(([k, v]) => <div key={k}><dt className="text-xs text-muted">{k}</dt><dd className="font-semibold">{v}</dd></div>)}</dl>}
      <div className="mt-16 flex justify-between text-sm"><span className="border-t border-ink/40 pt-1">Class teacher</span><span className="border-t border-ink/40 pt-1">Principal ({issuedBy})</span></div>
    </div>
  )
}
