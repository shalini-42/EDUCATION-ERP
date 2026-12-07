export type Gender = 'Male' | 'Female' | 'Other'
export type StudentStatus = 'Active' | 'Transferred' | 'Alumni' | 'Inactive'
export type AdmissionStatus = 'New' | 'Under Review' | 'Approved' | 'Rejected' | 'Enrolled'
export interface Doc { name: string; size: number }

export interface Section { id: string; name: string; teacherId?: string; capacity: number }
export interface SchoolClass { id: string; name: string; order: number; sections: Section[] }
export interface Teacher { id: string; name: string }

export interface Student {
  id: string
  admissionNo: string
  name: string
  gender: Gender
  dob: string
  classId: string
  sectionId: string
  rollNo: number
  status: StudentStatus
  parentIds: string[]
  phone: string
  address: string
  city: string
  pincode: string
  photo?: string
  documents: Doc[]
  admittedOn: string
  academicHistory: { year: string; className: string; result: string }[]
}

export interface Parent {
  id: string
  name: string
  relation: 'Father' | 'Mother' | 'Guardian'
  phone: string
  email: string
  occupation: string
  address: string
}

export interface Admission {
  id: string
  kind: 'Enquiry' | 'Application'
  applicantName: string
  gender: Gender
  dob: string
  classApplied: string
  guardianName: string
  phone: string
  email: string
  status: AdmissionStatus
  appliedOn: string
  notes: string
  documents: Doc[]
}

export interface Subject { id: string; name: string; code: string; category: 'Core' | 'Language' | 'Elective' | 'Co-curricular'; classIds: string[]; teacherId?: string }
export interface AcademicYear { id: string; label: string; startDate: string; endDate: string; current: boolean }

// ---- Phase 3 ----
export type AttendanceStatus = 'Present' | 'Absent' | 'Late' | 'Leave'
/** One sheet per section (or 'staff') per date. `entries` maps a student or teacher id to a status. */
export interface AttendanceSheet { id: string; scope: 'student' | 'staff' | 'hostel'; scopeId: string; date: string; entries: Record<string, AttendanceStatus> }

export type ExamType = 'Unit Test' | 'Term Exam' | 'Half Yearly' | 'Annual'
export interface Exam { id: string; name: string; type: ExamType; startDate: string; endDate: string; maxMarks: number; passMarks: number; classIds: string[] }
export interface ExamSlot { id: string; examId: string; classId: string; subjectId: string; date: string; time: string; room: string }
export interface MarkRecord { id: string; examId: string; studentId: string; subjectId: string; marks: number }
export interface GradeBand { id: string; min: number; grade: string; remark: string }

export interface CalendarEvent { id: string; title: string; date: string; type: 'Holiday' | 'Exam' | 'Event' }

export const DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'] as const
export type Day = (typeof DAYS)[number]
export interface TimetableEntry { id: string; sectionId: string; classId: string; day: Day; period: number; subjectId: string; teacherId: string; room: string }

export interface Homework { id: string; title: string; description: string; classId: string; sectionId: string; subjectId: string; teacherId: string; assignedOn: string; dueDate: string; attachments: Doc[] }
export interface HomeworkSubmission { id: string; homeworkId: string; studentId: string; status: 'Submitted' | 'Late' | 'Pending'; submittedOn?: string; feedback: string }

// ---- Phase 4: staff, HR, payroll ----
export type StaffStatus = 'Active' | 'On Leave' | 'Resigned'
export interface StaffMember {
  id: string; empNo: string; name: string; gender: Gender; department: string; designation: string; joiningDate: string
  phone: string; email: string; address: string; status: StaffStatus; documents: Doc[]; photo?: string
}
export type LeaveType = 'Casual' | 'Sick' | 'Earned' | 'Unpaid'
export interface LeaveRequest { id: string; staffId: string; type: LeaveType; from: string; to: string; days: number; reason: string; status: 'Pending' | 'Approved' | 'Rejected'; appliedOn: string; decisionNote: string }
export interface SalaryStructure { id: string; staffId: string; basic: number; hraPct: number; da: number; transport: number; otherAllowance: number; pfPct: number; professionalTax: number; tds: number }
export interface PayrollEntry { id: string; month: string; staffId: string; basic: number; allowances: number; gross: number; pf: number; professionalTax: number; tds: number; unpaidDays: number; lopDeduction: number; totalDeductions: number; net: number; status: 'Draft' | 'Processed'; processedOn?: string }

// ---- Phase 4: fees ----
export interface FeeCategory { id: string; name: string; frequency: 'Annual' | 'Term' | 'Monthly' | 'One-time'; optional: boolean; defaultAmount: number }
export interface FeeStructure { id: string; classId: string; items: { categoryId: string; amount: number }[] }
/** Per-student assignment: concession (percent), discount (flat), and optional categories such as transport. */
export interface FeeAccount { id: string; studentId: string; concessionPercent: number; concessionReason: string; discountAmount: number; discountReason: string; extraCategoryIds: string[] }
export type PayMode = 'Cash' | 'UPI (simulated)' | 'Card (simulated)' | 'Cheque' | 'Bank transfer'
export interface FeePayment { id: string; receiptNo: string; studentId: string; amount: number; lateFee: number; lateFeeWaived: number; date: string; mode: PayMode; note: string }
export interface FeeSettings { id: string; lateFeePerDay: number; graceDays: number; lateFeeCap: number }

// ---- Phase 5: facilities ----
export interface LibraryCategory { id: string; name: string }
export interface Book { id: string; accessionNo: string; title: string; author: string; categoryId: string; isbn: string; copies: number; shelf: string }
export interface BookIssue { id: string; bookId: string; memberType: 'Student' | 'Staff'; memberId: string; issuedOn: string; dueDate: string; returnedOn?: string; fine: number }

export interface Vehicle { id: string; regNo: string; type: 'Bus' | 'Van'; capacity: number; driverId?: string; status: 'Active' | 'Maintenance'; insuranceExpiry: string; fitnessExpiry: string }
export interface Driver { id: string; name: string; phone: string; licenseNo: string; licenseExpiry: string }
export interface RouteStop { id: string; name: string; pickupTime: string }
export interface TransportRoute { id: string; name: string; vehicleId?: string; monthlyFee: number; stops: RouteStop[] }
export interface TransportAllocation { id: string; studentId: string; routeId: string; stopId: string }

export interface Hostel { id: string; name: string; type: 'Boys' | 'Girls'; warden: string; monthlyFee: number; messFee: number }
export interface HostelRoom { id: string; hostelId: string; roomNo: string; floor: number; capacity: number }
export interface HostelAllocation { id: string; studentId: string; roomId: string; joinedOn: string }

export type CertificateType = 'Bonafide' | 'Study' | 'Transfer' | 'Character' | 'Custom'
export interface CertificateRecord { id: string; certNo: string; type: CertificateType; studentId: string; issuedOn: string; purpose: string; conduct: string; customTitle: string; customBody: string; issuedBy: string }

export type AnnouncementKind = 'Announcement' | 'Notice' | 'Circular' | 'Event'
export type Audience = 'All' | 'Parents' | 'Teachers' | 'Students'
export interface Announcement { id: string; title: string; body: string; kind: AnnouncementKind; audience: Audience; date: string; eventDate?: string; pinned: boolean; author: string }
export interface SchoolMessage { id: string; subject: string; body: string; toGroup: 'Parents' | 'Teachers' | 'Students'; toLabel: string; recipientIds: string[]; sentAt: string; author: string }

// ---- Phase 6: settings, platform ----
export interface NotificationPref { email: boolean; sms: boolean; push: boolean }
export interface SchoolSettings {
  id: string; name: string; tagline: string; board: string; affiliationNo: string; established: string; logo?: string
  address: string; city: string; state: string; pincode: string; phone: string; email: string; website: string
  startTime: string; endTime: string; workingDays: string[]; term1Start: string; term1End: string; term2Start: string; term2End: string
  defaultSectionCapacity: number
  promotion: { minAttendance: number; minPercent: number; maxFailedSubjects: number }
  notifications: Record<string, NotificationPref>
  dateFormat: 'dd MMM yyyy' | 'dd/MM/yyyy'
}
export interface UserAccount { id: string; name: string; email: string; role: import('./roles').Role; status: 'Active' | 'Disabled' }

export interface Plan { id: string; name: string; pricePerMonth: number; studentLimit: number; trialDays: number; features: string[]; active: boolean }
export type InstitutionStatus = 'Active' | 'Trial' | 'Suspended' | 'Expired'
export interface Institution {
  id: string; name: string; code: string; city: string; state: string; board: 'CBSE' | 'ICSE' | 'State Board'; principal: string; email: string; phone: string
  students: number; staff: number; status: InstitutionStatus; planId: string; subscriptionStart: string; subscriptionEnd: string; createdOn: string
}
export interface PlatformSettings { id: string; productName: string; supportEmail: string; defaultTrialDays: number; maintenanceMode: boolean; allowSelfSignup: boolean; boards: string[] }
