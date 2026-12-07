import type { Announcement, Audience } from '@/types/school'
import type { Role } from '@/types/roles'

export const audiencesFor = (role: Role): Audience[] => {
  if (role === 'institution_admin' || role === 'principal' || role === 'super_admin') return ['All', 'Parents', 'Teachers', 'Students']
  if (role === 'parent') return ['All', 'Parents']
  if (role === 'student') return ['All', 'Students']
  return ['All', 'Teachers']
}
export const canPost = (role: Role) => role === 'institution_admin' || role === 'principal' || role === 'teacher'
export const visibleTo = (items: Announcement[], role: Role) => items.filter((a) => audiencesFor(role).includes(a.audience))
