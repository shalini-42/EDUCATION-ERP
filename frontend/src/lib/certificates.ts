import { format, parseISO } from 'date-fns'
import type { CertificateRecord, CertificateType, Parent, Student } from '@/types/school'

export const certificatePrefix: Record<CertificateType, string> = { Bonafide: 'BON', Study: 'STU', Transfer: 'TC', Character: 'CHR', Custom: 'CUS' }
export const conducts = ['Excellent', 'Very good', 'Good', 'Satisfactory']
const d = (s: string) => { try { return format(parseISO(s), 'dd MMMM yyyy') } catch { return s } }

export interface CertificateText { title: string; paragraphs: string[]; details?: [string, string][] }

export function buildCertificate(rec: Pick<CertificateRecord, 'type' | 'issuedOn' | 'purpose' | 'conduct' | 'customTitle' | 'customBody'>, student: Student, parents: Parent[], className: string, year = '2026-27'): CertificateText {
  const rel = student.gender === 'Female' ? 'daughter' : student.gender === 'Male' ? 'son' : 'ward'
  const he = student.gender === 'Female' ? 'She' : student.gender === 'Male' ? 'He' : 'The student'
  const his = student.gender === 'Female' ? 'her' : student.gender === 'Male' ? 'his' : 'their'
  const guardian = parents[0]?.name ?? 'the guardian'
  const who = `${student.name}, ${rel} of ${guardian}`
  const purpose = rec.purpose.trim() ? ` This certificate is issued on request for ${rec.purpose.trim()}.` : ''
  switch (rec.type) {
    case 'Bonafide': return { title: 'Bonafide Certificate', paragraphs: [`This is to certify that ${who}, bearing admission number ${student.admissionNo}, is a bonafide student of this school and is studying in ${className} during the academic year ${year}. ${he} was born on ${d(student.dob)}.${purpose}`] }
    case 'Study': return { title: 'Study Certificate', paragraphs: [`This is to certify that ${who}, bearing admission number ${student.admissionNo}, has been studying in this school since ${d(student.admittedOn)} and is currently in ${className}. ${his[0].toUpperCase() + his.slice(1)} conduct has been ${(rec.conduct || 'good').toLowerCase()}.${purpose}`] }
    case 'Character': return { title: 'Character Certificate', paragraphs: [`This is to certify that ${who}, bearing admission number ${student.admissionNo}, is a student of ${className} in this school. To the best of our knowledge, ${his} character and conduct have been ${(rec.conduct || 'good').toLowerCase()}.${purpose}`] }
    case 'Transfer': return { title: 'Transfer Certificate', paragraphs: [`This is to certify that ${who} was a student of this school. The particulars are given below.`, `${he} is leaving the school${rec.purpose.trim() ? ` for the following reason: ${rec.purpose.trim()}` : ''}. All dues have been cleared as per school records. Conduct and character: ${(rec.conduct || 'good').toLowerCase()}.`], details: [['Admission number', student.admissionNo], ['Date of birth', d(student.dob)], ['Date of admission', d(student.admittedOn)], ['Class last studied', className], ['Date of leaving', d(rec.issuedOn)]] }
    default: {
      const fill = (t: string) => t.replace(/\{name\}/g, student.name).replace(/\{class\}/g, className).replace(/\{admissionNo\}/g, student.admissionNo).replace(/\{guardian\}/g, guardian)
      return { title: rec.customTitle.trim() || 'Certificate', paragraphs: fill(rec.customBody).split(/\n+/).filter(Boolean) }
    }
  }
}
