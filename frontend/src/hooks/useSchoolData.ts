import { useCallback, useMemo } from 'react'
import { useRepository } from './useRepository'
import { staffRepo, admissionRepo, classRepo, parentRepo, studentRepo, subjectRepo, yearRepo } from '@/services/school'

/** Shared lookups so pages never re-implement class/section/teacher name resolution. */
export function useClassLookup() {
  const { records: classes } = useRepository(classRepo)
  const sorted = useMemo(() => [...classes].sort((a, b) => a.order - b.order), [classes])
  const sectionLabel = useCallback((classId: string, sectionId: string) => {
    const c = classes.find((x) => x.id === classId)
    const s = c?.sections.find((x) => x.id === sectionId)
    return c ? `${c.name}${s ? `-${s.name}` : ''}` : 'Unassigned'
  }, [classes])
  const { records: staff } = useRepository(staffRepo)
  const teachers = useMemo(() => staff.filter((s) => s.department === 'Teaching' && s.status !== 'Resigned').map((s) => ({ id: s.id, name: s.name })), [staff])
  const teacherName = useCallback((id?: string) => staff.find((t) => t.id === id)?.name ?? 'Not assigned', [staff])
  return { classes: sorted, sectionLabel, teacherName, teachers }
}

export const useStudents = () => useRepository(studentRepo)
export const useParents = () => useRepository(parentRepo)
export const useAdmissions = () => useRepository(admissionRepo)
export const useClasses = () => useRepository(classRepo)
export const useSubjects = () => useRepository(subjectRepo)
export const useYears = () => useRepository(yearRepo)

import { attendanceRepo, calendarRepo, examRepo, gradingRepo, homeworkRepo, markRepo, slotRepo, submissionRepo, timetableRepo } from '@/services/school'
import { useAuth } from '@/features/auth/AuthContext'

export const useAttendance = () => useRepository(attendanceRepo)
export const useExams = () => useRepository(examRepo)
export const useExamSlots = () => useRepository(slotRepo)
export const useMarks = () => useRepository(markRepo)
export const useGrading = () => useRepository(gradingRepo)
export const useCalendar = () => useRepository(calendarRepo)
export const useTimetable = () => useRepository(timetableRepo)
export const useHomework = () => useRepository(homeworkRepo)
export const useSubmissions = () => useRepository(submissionRepo)

/** For the Student and Parent demo roles: the student whose data they see. Demo mapping: Aarav Patil (s1). */
export function useLearner() {
  const { user } = useAuth()
  const { records } = useStudents()
  const isLearner = user?.role === 'student' || user?.role === 'parent'
  const student = isLearner ? records.find((s) => s.id === 's1') : undefined
  return { isLearner, student }
}

import { feeAccountRepo, feeCategoryRepo, feePaymentRepo, feeSettingsRepo, feeStructureRepo, leaveRepo, payrollRepo, salaryRepo } from '@/services/school'

export const useStaff = () => useRepository(staffRepo)
export const useLeave = () => useRepository(leaveRepo)
export const useSalary = () => useRepository(salaryRepo)
export const usePayroll = () => useRepository(payrollRepo)
export const useFeeCategories = () => useRepository(feeCategoryRepo)
export const useFeeStructures = () => useRepository(feeStructureRepo)
export const useFeeAccounts = () => useRepository(feeAccountRepo)
export const useFeePayments = () => useRepository(feePaymentRepo)
export const useFeeSettings = () => {
  const r = useRepository(feeSettingsRepo)
  return { ...r, settings: r.records[0] ?? { id: 'fset1', lateFeePerDay: 10, graceDays: 5, lateFeeCap: 500 } }
}

import { announcementRepo, bookRepo, certificateRepo, driverRepo, hostelAllocRepo, hostelRepo, issueRepo, libraryCategoryRepo, messageRepo, roomRepo, routeRepo, transportAllocRepo, vehicleRepo } from '@/services/school'

export const useLibraryCategories = () => useRepository(libraryCategoryRepo)
export const useBooks = () => useRepository(bookRepo)
export const useIssues = () => useRepository(issueRepo)
export const useVehicles = () => useRepository(vehicleRepo)
export const useDrivers = () => useRepository(driverRepo)
export const useRoutes = () => useRepository(routeRepo)
export const useTransportAllocs = () => useRepository(transportAllocRepo)
export const useHostels = () => useRepository(hostelRepo)
export const useRooms = () => useRepository(roomRepo)
export const useHostelAllocs = () => useRepository(hostelAllocRepo)
export const useCertificates = () => useRepository(certificateRepo)
export const useAnnouncements = () => useRepository(announcementRepo)
export const useMessages = () => useRepository(messageRepo)

import { institutionRepo, planRepo, platformRepo, schoolSettingsRepo, userRepo } from '@/services/school'
import { seedSchoolSettings } from '@/mocks/platform'

export const useUsers = () => useRepository(userRepo)
export const usePlans = () => useRepository(planRepo)
export const useInstitutions = () => useRepository(institutionRepo)
export const usePlatform = () => {
  const r = useRepository(platformRepo)
  return { ...r, settings: r.records[0] }
}
/** School profile and preferences (single record). Falls back to seed defaults until storage is read. */
export const useSchoolSettings = () => {
  const r = useRepository(schoolSettingsRepo)
  return { ...r, settings: r.records[0] ?? seedSchoolSettings()[0] }
}
