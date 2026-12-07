export type Role =
  | 'super_admin' | 'institution_admin' | 'principal' | 'teacher' | 'accountant'
  | 'hr_manager' | 'librarian' | 'parent' | 'student'

export interface DemoUser {
  id: string
  name: string
  email: string
  role: Role
  initials: string
}
