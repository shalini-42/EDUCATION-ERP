import { z } from 'zod'

export const studentSchema = z.object({
  name: z.string().trim().min(2, 'Enter the student’s full name'),
  gender: z.enum(['Male', 'Female', 'Other']),
  dob: z.string().min(1, 'Choose a date of birth'),
  classId: z.string().min(1, 'Choose a class'),
  sectionId: z.string().min(1, 'Choose a section'),
  rollNo: z.string().regex(/^\d{1,3}$/, 'Enter a roll number (1 to 3 digits)'),
  status: z.enum(['Active', 'Transferred', 'Alumni', 'Inactive']),
  parentId: z.string().min(1, 'Choose a parent or guardian'),
  secondParentId: z.string().optional(),
  phone: z.string().regex(/^[6-9]\d{9}$/, 'Enter a 10-digit Indian mobile number'),
  address: z.string().trim().min(5, 'Enter the address'),
  city: z.string().trim().min(2, 'Enter the city'),
  pincode: z.string().regex(/^\d{6}$/, 'Enter a 6-digit PIN code'),
})
export type StudentFormValues = z.infer<typeof studentSchema>
