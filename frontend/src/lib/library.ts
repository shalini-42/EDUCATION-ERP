import { differenceInCalendarDays, format, parseISO } from 'date-fns'
import type { BookIssue } from '@/types/school'

export const FINE_PER_DAY = 2
export const LOAN_DAYS = 14

export const daysOverdue = (issue: BookIssue, today = new Date()) => (issue.returnedOn ? 0 : Math.max(0, differenceInCalendarDays(today, parseISO(issue.dueDate))))
export const fineFor = (issue: BookIssue, on = new Date()) => {
  const end = issue.returnedOn ? parseISO(issue.returnedOn) : on
  return Math.max(0, differenceInCalendarDays(end, parseISO(issue.dueDate))) * FINE_PER_DAY
}
export const issueStatus = (i: BookIssue): 'Returned' | 'Overdue' | 'Issued' => (i.returnedOn ? 'Returned' : daysOverdue(i) > 0 ? 'Overdue' : 'Issued')
export const todayIso = () => format(new Date(), 'yyyy-MM-dd')
