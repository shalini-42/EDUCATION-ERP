// Demo data only. Replace with service/adapter calls when a backend exists.
export const notifications = [
  { id: 'n1', title: '12 new admission applications for Class 1', time: '10 minutes ago' },
  { id: 'n2', title: 'Unit Test 2 marks pending for Class 8-B', time: '1 hour ago' },
  { id: 'n3', title: 'Term 2 fee reminder is scheduled for 5 Dec', time: 'Yesterday' },
]

export const months = ['Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov']

export const enrollmentTrend = months.map((m, i) => ({ month: m, students: [1180, 1204, 1236, 1249, 1262, 1278][i] }))
export const attendanceTrend = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((d, i) => ({ day: d, present: [94, 95, 93, 96, 92, 90][i] }))
export const feeCollection = months.map((m, i) => ({ month: m, collected: [18.2, 12.4, 9.8, 11.1, 8.6, 10.3][i], pending: [2.1, 3.0, 3.4, 2.8, 3.9, 3.2][i] }))
export const classDistribution = ['Nursery', '1–2', '3–5', '6–8', '9–10', '11–12'].map((c, i) => ({ band: c, students: [96, 188, 301, 322, 238, 133][i] }))

export const adminKpis = {
  students: 1278, teachers: 74, staff: 112, parents: 1043, classes: 38,
  todayAttendance: '94.2%', feeCollected: 7050000, feePending: 1840000,
}

export const recentAdmissions = [
  { id: 'a1', name: 'Ishaan Bhosale', klass: 'Class 1', status: 'New' },
  { id: 'a2', name: 'Diya Menon', klass: 'Class 6', status: 'Under Review' },
  { id: 'a3', name: 'Kabir Singh', klass: 'Class 9', status: 'Approved' },
  { id: 'a4', name: 'Ananya Gupta', klass: 'Nursery', status: 'Enrolled' },
]

export const upcomingEvents = [
  { id: 'e1', title: 'Unit Test 2 begins', date: '08 Dec' },
  { id: 'e2', title: 'Parent–teacher meeting', date: '13 Dec' },
  { id: 'e3', title: 'Annual Day rehearsal', date: '18 Dec' },
  { id: 'e4', title: 'Winter break starts', date: '24 Dec' },
]

export const activities = [
  'Fee receipt FR-20931 recorded for Class 5-A',
  'Meera Joshi marked attendance for Class 8-B',
  'New circular published: Winter timings',
  'Kabir Singh’s application was approved',
]

export const roleSummaries: Record<string, { title: string; items: { label: string; value: string }[] }> = {
  super_admin: { title: 'Platform overview', items: [{ label: 'Active institutions', value: '248' }, { label: 'Monthly recurring revenue', value: '₹18,42,000' }, { label: 'Plans expiring in 30 days', value: '14' }, { label: 'Open support tickets', value: '9' }] },
  principal: { title: 'School performance', items: [{ label: 'Today’s attendance', value: '94.2%' }, { label: 'Average Term 1 score', value: '76.8%' }, { label: 'Teachers on leave today', value: '4' }, { label: 'Upcoming exams', value: '3' }] },
  teacher: { title: 'Your day', items: [{ label: 'Classes today', value: '5' }, { label: 'Attendance to mark', value: '2' }, { label: 'Homework to review', value: '17' }, { label: 'Marks pending', value: '1 class' }] },
  accountant: { title: 'Fee desk', items: [{ label: 'Collected this month', value: '₹10,30,000' }, { label: 'Pending balance', value: '₹18,40,000' }, { label: 'Receipts today', value: '31' }, { label: 'Defaulters over 30 days', value: '57' }] },
  hr_manager: { title: 'People desk', items: [{ label: 'Staff present today', value: '104 / 112' }, { label: 'Leave requests awaiting', value: '6' }, { label: 'Payroll run', value: 'Due 28 Dec' }, { label: 'New joiners this month', value: '3' }] },
  librarian: { title: 'Library desk', items: [{ label: 'Books issued', value: '412' }, { label: 'Due today', value: '23' }, { label: 'Overdue', value: '38' }, { label: 'New titles this term', value: '64' }] },
  parent: { title: 'Aarav, Class 7-A', items: [{ label: 'Attendance', value: '96%' }, { label: 'Latest exam', value: '82% (Unit Test 1)' }, { label: 'Fee due', value: '₹12,500 by 15 Dec' }, { label: 'Homework pending', value: '2' }] },
  student: { title: 'Class 7-A', items: [{ label: 'Attendance', value: '96%' }, { label: 'Homework due this week', value: '3' }, { label: 'Next exam', value: 'Maths, 8 Dec' }, { label: 'Latest result', value: '82%' }] },
}
