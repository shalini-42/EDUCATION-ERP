import type { DemoUser, Role } from '@/types/roles'

export const SCHOOL_NAME = 'Saraswati Vidya Mandir, Pune'

export const roleLabels: Record<Role, string> = {
  super_admin: 'Super Admin',
  institution_admin: 'Institution Admin',
  principal: 'Principal',
  teacher: 'Teacher',
  accountant: 'Accountant',
  hr_manager: 'HR Manager',
  librarian: 'Librarian',
  parent: 'Parent',
  student: 'Student',
}

export const roleBlurbs: Record<Role, string> = {
  super_admin: 'Institutions, plans and platform health',
  institution_admin: 'Run the whole school',
  principal: 'Performance, attendance and exams',
  teacher: 'Classes, attendance, homework, marks',
  accountant: 'Fees, receipts and balances',
  hr_manager: 'Staff, leave and payroll',
  librarian: 'Books, issues and returns',
  parent: 'Your child’s progress and fees',
  student: 'Timetable, homework and results',
}

export const demoUsers: Record<Role, DemoUser> = {
  super_admin: { id: 'u1', name: 'Rohan Deshpande', email: 'rohan@educore.demo', role: 'super_admin', initials: 'RD' },
  institution_admin: { id: 'u2', name: 'Anita Kulkarni', email: 'anita@svm.demo', role: 'institution_admin', initials: 'AK' },
  principal: { id: 'u3', name: 'Dr. Suresh Iyer', email: 'principal@svm.demo', role: 'principal', initials: 'SI' },
  teacher: { id: 'u4', name: 'Meera Joshi', email: 'meera@svm.demo', role: 'teacher', initials: 'MJ' },
  accountant: { id: 'u5', name: 'Vikram Shah', email: 'vikram@svm.demo', role: 'accountant', initials: 'VS' },
  hr_manager: { id: 'u6', name: 'Priya Nair', email: 'priya@svm.demo', role: 'hr_manager', initials: 'PN' },
  librarian: { id: 'u7', name: 'Kavita Rao', email: 'kavita@svm.demo', role: 'librarian', initials: 'KR' },
  parent: { id: 'u8', name: 'Sanjay Patil', email: 'sanjay@parent.demo', role: 'parent', initials: 'SP' },
  student: { id: 'u9', name: 'Aarav Patil', email: 'aarav@student.demo', role: 'student', initials: 'AP' },
}

export const DEMO_LOGIN = {
  email: 'admin@educore.com',
  password: 'Teams@123',
}