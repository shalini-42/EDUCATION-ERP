import { differenceInCalendarDays, parseISO } from 'date-fns'
import type { Institution, Plan } from '@/types/school'

export const planOf = (i: Institution, plans: Plan[]) => plans.find((p) => p.id === i.planId)
/** Monthly recurring revenue counts only paying, active subscriptions. */
export const mrrOf = (i: Institution, plans: Plan[]) => (i.status === 'Active' ? planOf(i, plans)?.pricePerMonth ?? 0 : 0)
export const daysLeft = (i: Institution) => differenceInCalendarDays(parseISO(i.subscriptionEnd), new Date())
export const overLimit = (i: Institution, plans: Plan[]) => { const p = planOf(i, plans); return !!p && i.students > p.studentLimit }
export const statusTone = { Active: 'success', Trial: 'warning', Suspended: 'danger', Expired: 'danger' } as const
