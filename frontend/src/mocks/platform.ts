import { addDays, format, subDays, subMonths } from 'date-fns'
import { SCHOOL_NAME, demoUsers } from '@/mocks/users'
import type { Institution, NotificationPref, Plan, PlatformSettings, SchoolSettings, UserAccount } from '@/types/school'

const iso = (d: Date) => format(d, 'yyyy-MM-dd')

export const NOTIFICATION_EVENTS: [string, string][] = [
  ['absent', 'Student marked absent'], ['fee', 'Fee reminders and receipts'], ['results', 'Exam results published'], ['homework', 'New homework assigned'], ['announce', 'New announcements and circulars'], ['leave', 'Leave application decisions'],
]
const pref = (email: boolean, sms: boolean, push: boolean): NotificationPref => ({ email, sms, push })

export const seedSchoolSettings = (): SchoolSettings[] => [{
  id: 'school1', name: SCHOOL_NAME, tagline: 'Learning with values', board: 'CBSE', affiliationNo: '1130456', established: '1998', address: '12, Karve Road, Kothrud', city: 'Pune', state: 'Maharashtra', pincode: '411038',
  phone: '9822012345', email: 'office@svm.demo', website: 'https://svm.example.org', startTime: '08:00', endTime: '14:15', workingDays: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'],
  term1Start: '2026-06-10', term1End: '2026-10-31', term2Start: '2026-11-09', term2End: '2027-04-15', defaultSectionCapacity: 40,
  promotion: { minAttendance: 75, minPercent: 33, maxFailedSubjects: 1 },
  notifications: { absent: pref(false, true, true), fee: pref(true, true, false), results: pref(true, false, true), homework: pref(false, false, true), announce: pref(true, false, true), leave: pref(true, false, false) },
  dateFormat: 'dd MMM yyyy',
}]

export const seedUsers = (): UserAccount[] => Object.values(demoUsers).map((u, i) => ({ id: `u${i + 1}`, name: u.name, email: u.email, role: u.role, status: 'Active' }))

export const seedPlans = (): Plan[] => [
  { id: 'pl1', name: 'Trial', pricePerMonth: 0, studentLimit: 100, trialDays: 14, features: ['Core modules', 'Up to 100 students', 'Email support'], active: true },
  { id: 'pl2', name: 'Starter', pricePerMonth: 4999, studentLimit: 500, trialDays: 0, features: ['All school modules', 'Up to 500 students', 'Email support'], active: true },
  { id: 'pl3', name: 'Growth', pricePerMonth: 9999, studentLimit: 1500, trialDays: 0, features: ['All school modules', 'Up to 1,500 students', 'Transport and hostel', 'Priority support'], active: true },
  { id: 'pl4', name: 'Enterprise', pricePerMonth: 19999, studentLimit: 5000, trialDays: 0, features: ['Everything in Growth', 'Up to 5,000 students', 'Multi-campus', 'Dedicated manager'], active: true },
]

export const seedInstitutions = (): Institution[] => {
  const now = new Date()
  const rows: [string, string, string, Institution['board'], string, number, number, Institution['status'], string, number, number][] = [
    [SCHOOL_NAME, 'Pune', 'Maharashtra', 'CBSE', 'Dr. Suresh Iyer', 1278, 186, 'Active', 'pl3', -200, 165],
    ['Gyan Ganga Public School', 'Nashik', 'Maharashtra', 'CBSE', 'Meena Kapoor', 820, 94, 'Active', 'pl3', -300, 65],
    ['St. Anne’s High School', 'Mumbai', 'Maharashtra', 'ICSE', 'Fr. Joseph D’Costa', 1650, 160, 'Active', 'pl4', -150, 215],
    ['Vidya Niketan', 'Indore', 'Madhya Pradesh', 'State Board', 'R. K. Tiwari', 430, 48, 'Active', 'pl2', -90, 275],
    ['Lotus Valley School', 'Jaipur', 'Rajasthan', 'CBSE', 'Anjali Mathur', 980, 110, 'Active', 'pl3', -330, 35],
    ['Sunrise Academy', 'Surat', 'Gujarat', 'CBSE', 'Hiren Patel', 610, 72, 'Active', 'pl2', -60, 305],
    ['Kendriya Shiksha Mandir', 'Lucknow', 'Uttar Pradesh', 'State Board', 'S. N. Mishra', 480, 60, 'Expired', 'pl2', -400, -35],
    ['Little Scholars School', 'Bengaluru', 'Karnataka', 'ICSE', 'Divya Rao', 90, 38, 'Trial', 'pl1', -5, 9],
    ['Navjyoti Vidyalaya', 'Bhopal', 'Madhya Pradesh', 'CBSE', 'Pankaj Saxena', 75, 12, 'Trial', 'pl1', -9, 5],
    ['Greenfield International', 'Hyderabad', 'Telangana', 'CBSE', 'Ravi Teja', 1320, 140, 'Active', 'pl3', -120, 245],
    ['Don Bosco School', 'Kolkata', 'West Bengal', 'ICSE', 'Fr. Thomas Roy', 1480, 152, 'Suspended', 'pl3', -250, 115],
    ['Saraswati Shishu Mandir', 'Patna', 'Bihar', 'State Board', 'Usha Singh', 390, 44, 'Active', 'pl2', -30, 335],
    ['Modern Scholars Academy', 'Chennai', 'Tamil Nadu', 'CBSE', 'Lakshmi Narayanan', 1100, 125, 'Active', 'pl3', -180, 185],
    ['Rainbow Kids School', 'Chandigarh', 'Punjab', 'CBSE', 'Harpreet Kaur', 260, 30, 'Active', 'pl2', -20, 345],
  ]
  return rows.map(([name, city, state, board, principal, students, staff, status, planId, startOff, endOff], i) => ({
    id: `i${i + 1}`, name, code: `EDU-${String(1001 + i)}`, city, state, board, principal, email: `admin@${name.toLowerCase().replace(/[^a-z]+/g, '').slice(0, 14)}.example.org`, phone: `98${String(20 + i).padStart(2, '0')}${String(100000 + i * 7311).slice(0, 6)}`,
    students, staff, status, planId, subscriptionStart: iso(addDays(now, startOff)), subscriptionEnd: iso(addDays(now, endOff)), createdOn: iso(subMonths(subDays(now, i * 9), Math.max(0, 14 - i))),
  }))
}

export const seedPlatform = (): PlatformSettings[] => [{ id: 'plat1', productName: 'EDUCORE ERP', supportEmail: 'support@educore.example', defaultTrialDays: 14, maintenanceMode: false, allowSelfSignup: false, boards: ['CBSE', 'ICSE', 'State Board'] }]
