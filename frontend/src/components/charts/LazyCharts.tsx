import { lazy, Suspense, type ComponentProps } from 'react'
import type * as C from './charts'

// The chart library is large, so charts load after the rest of the page has rendered.
const Enrollment = lazy(() => import('./charts').then((m) => ({ default: m.EnrollmentChart })))
const Attendance = lazy(() => import('./charts').then((m) => ({ default: m.AttendanceChart })))
const Fee = lazy(() => import('./charts').then((m) => ({ default: m.FeeChart })))
const Distribution = lazy(() => import('./charts').then((m) => ({ default: m.DistributionChart })))

const Skeleton = () => <div role="status" aria-label="Loading chart" className="h-[240px] animate-pulse rounded-xl bg-sky-soft/60" />

export const EnrollmentChart = (p: ComponentProps<typeof C.EnrollmentChart>) => <Suspense fallback={<Skeleton />}><Enrollment {...p} /></Suspense>
export const AttendanceChart = (p: ComponentProps<typeof C.AttendanceChart>) => <Suspense fallback={<Skeleton />}><Attendance {...p} /></Suspense>
export const FeeChart = (p: ComponentProps<typeof C.FeeChart>) => <Suspense fallback={<Skeleton />}><Fee {...p} /></Suspense>
export const DistributionChart = (p: ComponentProps<typeof C.DistributionChart>) => <Suspense fallback={<Skeleton />}><Distribution {...p} /></Suspense>
