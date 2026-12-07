import {
  LayoutDashboard, UserPlus, GraduationCap, Users, School, BookOpen, CalendarCheck, ClipboardList,
  IndianRupee, Clock, NotebookPen, Briefcase, Wallet, Library, Bus, BedDouble, Award, Megaphone,
  BarChart3, Settings, Building2, CreditCard, LineChart, type LucideIcon,
} from 'lucide-react'
import type { Role } from '@/types/roles'

export interface NavItem {
  label: string
  icon: LucideIcon
  /** Route path. Items without `to` are shown disabled with the phase that will build them. */
  to?: string
  phase?: number
}
export interface NavGroup { label?: string; items: NavItem[] }

const dash: NavItem = { label: 'Dashboard', icon: LayoutDashboard, to: '/dashboard' }

const school: NavGroup[] = [
  { items: [dash] },
  {
    label: 'People',
    items: [
      { label: 'Admissions', icon: UserPlus, to: '/admissions' },
      { label: 'Students', icon: GraduationCap, to: '/students' },
      { label: 'Parents', icon: Users, to: '/parents' },
      { label: 'Staff', icon: Briefcase, to: '/staff' },
    ],
  },
  {
    label: 'Academics',
    items: [
      { label: 'Classes & Sections', icon: School, to: '/classes' },
      { label: 'Academics', icon: BookOpen, to: '/academics' },
      { label: 'Attendance', icon: CalendarCheck, to: '/attendance' },
      { label: 'Examinations', icon: ClipboardList, to: '/examinations' },
      { label: 'Timetable', icon: Clock, to: '/timetable' },
      { label: 'Homework', icon: NotebookPen, to: '/homework' },
    ],
  },
  {
    label: 'Finance & HR',
    items: [
      { label: 'Fees', icon: IndianRupee, to: '/fees' },
      { label: 'HR', icon: Users, to: '/hr' },
      { label: 'Payroll', icon: Wallet, to: '/payroll' },
    ],
  },
  {
    label: 'Facilities',
    items: [
      { label: 'Library', icon: Library, to: '/library' },
      { label: 'Transport', icon: Bus, to: '/transport' },
      { label: 'Hostel', icon: BedDouble, to: '/hostel' },
      { label: 'Certificates', icon: Award, to: '/certificates' },
      { label: 'Communication', icon: Megaphone, to: '/communication' },
    ],
  },
  {
    label: 'Insights',
    items: [
      { label: 'Reports', icon: BarChart3, to: '/reports' },
      { label: 'Settings', icon: Settings, to: '/settings' },
    ],
  },
]

const focused = (items: NavItem[]): NavGroup[] => [{ items: [dash] }, { label: 'Your work', items }]

export const navByRole: Record<Role, NavGroup[]> = {
  super_admin: focused([
    { label: 'Institutions', icon: Building2, to: '/institutions' },
    { label: 'Plans & subscriptions', icon: CreditCard, to: '/plans' },
    { label: 'Platform analytics', icon: LineChart, to: '/platform-analytics' },
    { label: 'Platform settings', icon: Settings, to: '/platform-settings' },
  ]),
  institution_admin: school,
  principal: school.filter((g) => g.label !== 'Finance & HR').map((g) => ({ ...g, items: g.items.filter((i) => i.label !== 'Settings') })),
  teacher: focused([
    { label: 'My classes', icon: School, to: '/classes' },
    { label: 'Attendance', icon: CalendarCheck, to: '/attendance' },
    { label: 'Homework', icon: NotebookPen, to: '/homework' },
    { label: 'Marks entry', icon: ClipboardList, to: '/examinations' },
    { label: 'Timetable', icon: Clock, to: '/timetable' },
    { label: 'Announcements', icon: Megaphone, to: '/communication' },
  ]),
  accountant: focused([
    { label: 'Fee collection', icon: IndianRupee, to: '/fees' },
    { label: 'Pending fees', icon: Wallet, to: '/fees?tab=pending' },
    { label: 'Reports', icon: BarChart3, to: '/reports' },
  ]),
  hr_manager: focused([
    { label: 'Staff', icon: Briefcase, to: '/staff' },
    { label: 'Leave & attendance', icon: CalendarCheck, to: '/hr' },
    { label: 'Payroll', icon: Wallet, to: '/payroll' },
  ]),
  librarian: focused([
    { label: 'Book catalog', icon: Library, to: '/library' },
    { label: 'Issue & return', icon: BookOpen, to: '/library?tab=issue' },
    { label: 'Overdue books', icon: Clock, to: '/library?tab=overdue' },
  ]),
  parent: focused([
    { label: 'My children', icon: Users, to: '/children' },
    { label: 'Attendance', icon: CalendarCheck, to: '/attendance' },
    { label: 'Results', icon: ClipboardList, to: '/examinations' },
    { label: 'Fees', icon: IndianRupee, to: '/fees' },
    { label: 'Announcements', icon: Megaphone, to: '/communication' },
  ]),
  student: focused([
    { label: 'Timetable', icon: Clock, to: '/timetable' },
    { label: 'Attendance', icon: CalendarCheck, to: '/attendance' },
    { label: 'Homework', icon: NotebookPen, to: '/homework' },
    { label: 'Results', icon: ClipboardList, to: '/examinations' },
    { label: 'Announcements', icon: Megaphone, to: '/communication' },
  ]),
}
