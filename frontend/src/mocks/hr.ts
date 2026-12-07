import { addMonths, format, subMonths } from 'date-fns'
import { teachers } from '@/mocks/school'
import type { LeaveRequest, PayrollEntry, SalaryStructure, StaffMember } from '@/types/school'
import { computePayroll } from '@/lib/payroll'

const others: [string, string, string, string][] = [
  ['Kavita Rao', 'Library', 'Librarian', 'Female'], ['Vikram Shah', 'Accounts', 'Accountant', 'Male'], ['Priya Nair', 'HR', 'HR Manager', 'Female'],
  ['Anita Kulkarni', 'Administration', 'Administrator', 'Female'], ['Suresh Iyer', 'Administration', 'Principal', 'Male'], ['Ganesh Pawar', 'Administration', 'Office Clerk', 'Male'],
  ['Rekha More', 'Administration', 'Receptionist', 'Female'], ['Sanjay Gaikwad', 'Transport', 'Driver', 'Male'], ['Ramesh Yadav', 'Transport', 'Driver', 'Male'],
  ['Shobha Jadhav', 'Support', 'Attendant', 'Female'], ['Mohan Lal', 'Support', 'Security', 'Male'], ['Dr. Alka Rane', 'Health', 'School Nurse', 'Female'], ['Tushar Bende', 'IT', 'IT Technician', 'Male'], ['Leena D’Souza', 'Administration', 'Admissions Officer', 'Female'],
]
const subj = ['English', 'Mathematics', 'Hindi', 'Science', 'Social Studies', 'Physics', 'Chemistry', 'Computer Science', 'Marathi', 'Physical Education']
const pad = (n: number) => String(n).padStart(2, '0')

export const seedStaff = (): StaffMember[] => [
  ...teachers.map((t, i): StaffMember => ({ id: t.id, empNo: `EMP${1001 + i}`, name: t.name, gender: [2, 6, 4, 8].includes(i) || i === 0 ? 'Female' : 'Male', department: 'Teaching', designation: `${subj[i]} Teacher`, joiningDate: `${2012 + (i % 10)}-06-${pad(1 + i)}`, phone: `98${pad(10 + i)}55${pad(20 + i)}${pad(i)}`, email: `${t.name.toLowerCase().replace(/[^a-z]+/g, '.')}@svm.demo`, address: `${10 + i}, Kothrud, Pune`, status: i === 9 ? 'On Leave' : 'Active', documents: i % 3 === 0 ? [{ name: 'B.Ed certificate.pdf', size: 310000 }] : [] })),
  ...others.map(([name, department, designation, gender], i): StaffMember => ({ id: `t${11 + i}`, empNo: `EMP${1011 + i}`, name, gender: gender as 'Male' | 'Female', department, designation, joiningDate: `${2014 + (i % 9)}-04-${pad(1 + i)}`, phone: `97${pad(30 + i)}44${pad(40 + i)}${pad(i)}`, email: `${name.toLowerCase().replace(/[^a-z]+/g, '.')}@svm.demo`, address: `${30 + i}, Baner, Pune`, status: i === 12 ? 'Resigned' : 'Active', documents: [] })),
]

const basicFor = (designation: string, dept: string) => dept === 'Teaching' ? 32000 : /Principal/.test(designation) ? 85000 : /Manager|Accountant|Administrator|Librarian|Officer/.test(designation) ? 34000 : /Nurse|Technician/.test(designation) ? 26000 : 17000

export const seedSalary = (): SalaryStructure[] => seedStaff().map((s, i) => ({ id: `ss_${s.id}`, staffId: s.id, basic: basicFor(s.designation, s.department) + (i % 5) * 1500, hraPct: 20, da: 2500, transport: 1600, otherAllowance: s.department === 'Teaching' ? 1500 : 800, pfPct: 12, professionalTax: 200, tds: 0 }))

export const seedLeave = (): LeaveRequest[] => {
  const now = new Date()
  const d = (offset: number) => format(addMonths(now, 0), 'yyyy-MM-') + pad(Math.min(28, Math.max(1, now.getDate() + offset)))
  const rows: [string, LeaveRequest['type'], number, number, string, LeaveRequest['status']][] = [
    ['t3', 'Casual', 2, 3, 'Family function', 'Pending'], ['t5', 'Sick', -3, 2, 'Viral fever', 'Approved'], ['t8', 'Earned', 5, 5, 'Travel', 'Pending'],
    ['t10', 'Sick', -1, 3, 'Surgery recovery', 'Approved'], ['t2', 'Casual', -10, 1, 'Personal work', 'Approved'], ['t14', 'Unpaid', -6, 2, 'Out of station', 'Approved'], ['t4', 'Casual', 8, 2, 'Wedding', 'Rejected'],
  ]
  return rows.map(([staffId, type, off, days, reason, status], i) => ({ id: `l${i + 1}`, staffId, type, from: d(off), to: d(off + days - 1), days, reason, status, appliedOn: d(off - 3), decisionNote: status === 'Rejected' ? 'Exam duty on these dates.' : '' }))
}

export const seedPayroll = (): PayrollEntry[] => {
  const salaries = seedSalary()
  const out: PayrollEntry[] = []
  for (let m = 3; m >= 1; m--) {
    const month = format(subMonths(new Date(), m), 'yyyy-MM')
    salaries.filter((s) => seedStaff().find((x) => x.id === s.staffId)?.status !== 'Resigned').forEach((s) => out.push({ ...computePayroll(s, month, 0), id: `${month}_${s.staffId}`, status: 'Processed', processedOn: `${month}-28` }))
  }
  return out
}
