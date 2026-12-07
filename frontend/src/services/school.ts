import { createLocalRepository } from '@/services/adapters/localRepository'
import { seedAdmissions, seedClasses, seedParents, seedStudents, seedSubjects, seedYears } from '@/mocks/school'
import type { AcademicYear, Admission, Parent, SchoolClass, Student, Subject } from '@/types/school'

export const studentRepo = createLocalRepository<Student>('students', seedStudents, 's')
export const parentRepo = createLocalRepository<Parent>('parents', seedParents, 'p')
export const admissionRepo = createLocalRepository<Admission>('admissions', seedAdmissions, 'a')
export const classRepo = createLocalRepository<SchoolClass>('classes', seedClasses, 'c')
export const subjectRepo = createLocalRepository<Subject>('subjects', seedSubjects, 'sub')
export const yearRepo = createLocalRepository<AcademicYear>('years', seedYears, 'y')

import { seedAttendance, seedCalendar, seedExams, seedExamSlots, seedGrading, seedHomework, seedMarks, seedSubmissions, seedTimetable } from '@/mocks/academic'
import type { AttendanceSheet, CalendarEvent, Exam, ExamSlot, GradeBand, Homework, HomeworkSubmission, MarkRecord, TimetableEntry } from '@/types/school'

export const attendanceRepo = createLocalRepository<AttendanceSheet>('attendance', seedAttendance, 'att')
export const examRepo = createLocalRepository<Exam>('exams', seedExams, 'x')
export const slotRepo = createLocalRepository<ExamSlot>('examSlots', seedExamSlots, 'xs')
export const markRepo = createLocalRepository<MarkRecord>('marks', seedMarks, 'm')
export const gradingRepo = createLocalRepository<GradeBand>('grading', seedGrading, 'g')
export const calendarRepo = createLocalRepository<CalendarEvent>('calendar', seedCalendar, 'ev')
export const timetableRepo = createLocalRepository<TimetableEntry>('timetable', seedTimetable, 'tt')
export const homeworkRepo = createLocalRepository<Homework>('homework', seedHomework, 'h')
export const submissionRepo = createLocalRepository<HomeworkSubmission>('submissions', seedSubmissions, 'hs')

import { seedFeeAccounts, seedFeeCategories, seedFeePayments, seedFeeSettings, seedFeeStructures } from '@/mocks/finance'
import { seedLeave, seedPayroll, seedSalary, seedStaff } from '@/mocks/hr'
import type { FeeAccount, FeeCategory, FeePayment, FeeSettings, FeeStructure, LeaveRequest, PayrollEntry, SalaryStructure, StaffMember } from '@/types/school'

export const staffRepo = createLocalRepository<StaffMember>('staff', seedStaff, 't')
export const leaveRepo = createLocalRepository<LeaveRequest>('leave', seedLeave, 'l')
export const salaryRepo = createLocalRepository<SalaryStructure>('salary', seedSalary, 'ss')
export const payrollRepo = createLocalRepository<PayrollEntry>('payroll', seedPayroll, 'pr')
export const feeCategoryRepo = createLocalRepository<FeeCategory>('feeCategories', seedFeeCategories, 'fc')
export const feeStructureRepo = createLocalRepository<FeeStructure>('feeStructures', seedFeeStructures, 'fst')
export const feeAccountRepo = createLocalRepository<FeeAccount>('feeAccounts', seedFeeAccounts, 'fa')
export const feePaymentRepo = createLocalRepository<FeePayment>('feePayments', seedFeePayments, 'fp')
export const feeSettingsRepo = createLocalRepository<FeeSettings>('feeSettings', seedFeeSettings, 'fset')

import { seedAnnouncements, seedBooks, seedCertificates, seedDrivers, seedHostelAllocations, seedHostelRooms, seedHostels, seedIssues, seedLibraryCategories, seedMessages, seedRoutes, seedTransportAllocations, seedVehicles } from '@/mocks/facilities'
import type { Announcement, Book, BookIssue, CertificateRecord, Driver, Hostel, HostelAllocation, HostelRoom, LibraryCategory, SchoolMessage, TransportAllocation, TransportRoute, Vehicle } from '@/types/school'

export const libraryCategoryRepo = createLocalRepository<LibraryCategory>('libraryCategories', seedLibraryCategories, 'lc')
export const bookRepo = createLocalRepository<Book>('books', seedBooks, 'b')
export const issueRepo = createLocalRepository<BookIssue>('bookIssues', seedIssues, 'bi')
export const vehicleRepo = createLocalRepository<Vehicle>('vehicles', seedVehicles, 'v')
export const driverRepo = createLocalRepository<Driver>('drivers', seedDrivers, 'd')
export const routeRepo = createLocalRepository<TransportRoute>('routes', seedRoutes, 'r')
export const transportAllocRepo = createLocalRepository<TransportAllocation>('transportAlloc', seedTransportAllocations, 'ta')
export const hostelRepo = createLocalRepository<Hostel>('hostels', seedHostels, 'h')
export const roomRepo = createLocalRepository<HostelRoom>('hostelRooms', seedHostelRooms, 'hr')
export const hostelAllocRepo = createLocalRepository<HostelAllocation>('hostelAlloc', seedHostelAllocations, 'ha')
export const certificateRepo = createLocalRepository<CertificateRecord>('certificates', seedCertificates, 'cr')
export const announcementRepo = createLocalRepository<Announcement>('announcements', seedAnnouncements, 'an')
export const messageRepo = createLocalRepository<SchoolMessage>('messages', seedMessages, 'ms')

import { seedInstitutions, seedPlans, seedPlatform, seedSchoolSettings, seedUsers } from '@/mocks/platform'
import type { Institution, Plan, PlatformSettings, SchoolSettings, UserAccount } from '@/types/school'

export const schoolSettingsRepo = createLocalRepository<SchoolSettings>('schoolSettings', seedSchoolSettings, 'school')
export const userRepo = createLocalRepository<UserAccount>('users', seedUsers, 'u')
export const planRepo = createLocalRepository<Plan>('plans', seedPlans, 'pl')
export const institutionRepo = createLocalRepository<Institution>('institutions', seedInstitutions, 'i')
export const platformRepo = createLocalRepository<PlatformSettings>('platform', seedPlatform, 'plat')
