import { useEffect, useState } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { Modal } from '@/components/dialogs/Modal'
import { Button } from '@/components/ui/Button'
import { DatePicker, FormField, SelectField, TextareaField } from '@/components/ui/Input'
import { FileUploader, ImageUploader } from '@/components/forms/Uploaders'
import { useClassLookup, useParents } from '@/hooks/useSchoolData'
import type { Doc, Student } from '@/types/school'
import { studentSchema, type StudentFormValues } from './studentSchema'

const blank: StudentFormValues = { name: '', gender: 'Male', dob: '', classId: '', sectionId: '', rollNo: '', status: 'Active', parentId: '', secondParentId: '', phone: '', address: '', city: 'Pune', pincode: '' }

export type StudentDraft = Omit<Student, 'id' | 'admissionNo' | 'admittedOn' | 'academicHistory'>

export function StudentFormModal({ open, onClose, student, onSave }: { open: boolean; onClose: () => void; student?: Student; onSave: (draft: StudentDraft) => void }) {
  const { classes } = useClassLookup()
  const { records: parents } = useParents()
  const [photo, setPhoto] = useState<string>()
  const [docs, setDocs] = useState<Doc[]>([])
  const { register, handleSubmit, watch, reset, formState: { errors } } = useForm<StudentFormValues>({ resolver: zodResolver(studentSchema), defaultValues: blank })

  useEffect(() => {
    if (!open) return
    if (student) {
      reset({ name: student.name, gender: student.gender, dob: student.dob, classId: student.classId, sectionId: student.sectionId, rollNo: String(student.rollNo), status: student.status, parentId: student.parentIds[0] ?? '', secondParentId: student.parentIds[1] ?? '', phone: student.phone, address: student.address, city: student.city, pincode: student.pincode })
      setPhoto(student.photo); setDocs(student.documents)
    } else { reset(blank); setPhoto(undefined); setDocs([]) }
  }, [open, student, reset])

  const classId = watch('classId')
  const sections = classes.find((c) => c.id === classId)?.sections ?? []
  const parentOptions = parents.map((p) => ({ value: p.id, label: `${p.name} (${p.relation})` }))

  const submit = handleSubmit((v) => {
    onSave({
      name: v.name, gender: v.gender, dob: v.dob, classId: v.classId, sectionId: v.sectionId, rollNo: Number(v.rollNo), status: v.status,
      parentIds: [v.parentId, v.secondParentId].filter((x): x is string => !!x && x !== v.parentId),
      phone: v.phone, address: v.address, city: v.city, pincode: v.pincode, photo, documents: docs,
    })
  })

  return (
    <Modal open={open} onClose={onClose} size="lg" title={student ? 'Edit student' : 'Add student'} description={student ? student.admissionNo : 'An admission number is generated when you save.'}
      footer={<><Button variant="secondary" onClick={onClose}>Cancel</Button><Button onClick={submit}>{student ? 'Save changes' : 'Add student'}</Button></>}>
      <form onSubmit={submit} noValidate className="space-y-5">
        <div className="form-section tone-teal space-y-4">
          <h3 className="text-sm font-bold text-ink">Photo</h3>
          <ImageUploader value={photo} onChange={setPhoto} />
        </div>
        <div className="form-section tone-blue space-y-4">
          <h3 className="text-sm font-bold text-ink">Student details</h3>
          <div className="grid gap-4 sm:grid-cols-2">
            <FormField label="Full name" error={errors.name?.message} {...register('name')} />
            <SelectField label="Gender" options={['Male', 'Female', 'Other'].map((g) => ({ value: g, label: g }))} {...register('gender')} />
            <DatePicker label="Date of birth" error={errors.dob?.message} {...register('dob')} />
            <SelectField label="Status" options={['Active', 'Transferred', 'Alumni', 'Inactive'].map((g) => ({ value: g, label: g }))} {...register('status')} />
          </div>
        </div>
        <div className="form-section tone-indigo space-y-4">
          <h3 className="text-sm font-bold text-ink">Class placement</h3>
          <div className="grid gap-4 sm:grid-cols-2">
            <SelectField label="Class" placeholder="Choose class" error={errors.classId?.message} options={classes.map((c) => ({ value: c.id, label: c.name }))} {...register('classId')} />
            <SelectField label="Section" placeholder={classId ? 'Choose section' : 'Choose class first'} error={errors.sectionId?.message} options={sections.map((s) => ({ value: s.id, label: s.name }))} {...register('sectionId')} />
            <FormField label="Roll number" inputMode="numeric" error={errors.rollNo?.message} {...register('rollNo')} />
          </div>
        </div>
        <div className="form-section tone-purple space-y-4">
          <h3 className="text-sm font-bold text-ink">Guardian and contact</h3>
          <div className="grid gap-4 sm:grid-cols-2">
            <FormField label="Contact phone" inputMode="tel" error={errors.phone?.message} {...register('phone')} />
            <SelectField label="Parent or guardian" placeholder="Choose parent" error={errors.parentId?.message} options={parentOptions} {...register('parentId')} />
            <SelectField label="Second parent (optional)" placeholder="None" options={parentOptions} {...register('secondParentId')} />
          </div>
        </div>
        <div className="form-section tone-cyan space-y-4">
          <h3 className="text-sm font-bold text-ink">Address</h3>
          <TextareaField label="Address" error={errors.address?.message} {...register('address')} />
          <div className="grid gap-4 sm:grid-cols-2">
            <FormField label="City" error={errors.city?.message} {...register('city')} />
            <FormField label="PIN code" inputMode="numeric" error={errors.pincode?.message} {...register('pincode')} />
          </div>
        </div>
        <div className="form-section tone-green space-y-4">
          <h3 className="text-sm font-bold text-ink">Documents</h3>
          <FileUploader value={docs} onChange={setDocs} label="Student documents" />
        </div>
      </form>
    </Modal>
  )
}
