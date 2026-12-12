import { useEffect, useState } from 'react'
import { useForm } from 'react-hook-form'
import { z } from 'zod'
import { zodResolver } from '@hookform/resolvers/zod'
import { Modal } from '@/components/dialogs/Modal'
import { Button } from '@/components/ui/Button'
import { DatePicker, FormField, SelectField, TextareaField } from '@/components/ui/Input'
import { FileUploader } from '@/components/forms/Uploaders'
import { useClassLookup } from '@/hooks/useSchoolData'
import type { Admission, Doc } from '@/types/school'

const schema = z.object({
  kind: z.enum(['Enquiry', 'Application']),
  applicantName: z.string().trim().min(2, 'Enter the applicant’s full name'),
  gender: z.enum(['Male', 'Female', 'Other']),
  dob: z.string().min(1, 'Choose a date of birth'),
  classApplied: z.string().min(1, 'Choose a class'),
  guardianName: z.string().trim().min(2, 'Enter the guardian’s name'),
  phone: z.string().regex(/^[6-9]\d{9}$/, 'Enter a 10-digit Indian mobile number'),
  email: z.string().email('Enter a valid email address'),
  notes: z.string(),
})
type Values = z.infer<typeof schema>
export type AdmissionDraft = Omit<Admission, 'id' | 'status' | 'appliedOn'>

const blank: Values = { kind: 'Application', applicantName: '', gender: 'Male', dob: '', classApplied: '', guardianName: '', phone: '', email: '', notes: '' }

export function AdmissionFormModal({ open, onClose, onSave, defaultKind }: { open: boolean; onClose: () => void; onSave: (d: AdmissionDraft) => void; defaultKind: 'Enquiry' | 'Application' }) {
  const { classes } = useClassLookup()
  const [docs, setDocs] = useState<Doc[]>([])
  const { register, handleSubmit, reset, formState: { errors } } = useForm<Values>({ resolver: zodResolver(schema), defaultValues: blank })
  useEffect(() => { if (open) { reset({ ...blank, kind: defaultKind }); setDocs([]) } }, [open, defaultKind, reset])
  const submit = handleSubmit((v) => onSave({ ...v, documents: docs }))
  return (
    <Modal open={open} onClose={onClose} size="lg" title="New admission" description="Record an enquiry, or a full application with documents."
      footer={<><Button variant="secondary" onClick={onClose}>Cancel</Button><Button onClick={submit}>Save</Button></>}>
      <form onSubmit={submit} noValidate className="space-y-5">
        <div className="form-section tone-pink space-y-4">
          <h3 className="text-sm font-bold text-ink">Application</h3>
          <div className="grid gap-4 sm:grid-cols-2">
            <SelectField label="Type" options={[{ value: 'Application', label: 'Application' }, { value: 'Enquiry', label: 'Enquiry' }]} {...register('kind')} />
            <SelectField label="Class applied for" placeholder="Choose class" error={errors.classApplied?.message} options={classes.map((c) => ({ value: c.name, label: c.name }))} {...register('classApplied')} />
          </div>
        </div>
        <div className="form-section tone-blue space-y-4">
          <h3 className="text-sm font-bold text-ink">Applicant</h3>
          <div className="grid gap-4 sm:grid-cols-2">
            <FormField label="Applicant name" error={errors.applicantName?.message} {...register('applicantName')} />
            <SelectField label="Gender" options={['Male', 'Female', 'Other'].map((g) => ({ value: g, label: g }))} {...register('gender')} />
            <DatePicker label="Date of birth" error={errors.dob?.message} {...register('dob')} />
          </div>
        </div>
        <div className="form-section tone-purple space-y-4">
          <h3 className="text-sm font-bold text-ink">Guardian contact</h3>
          <div className="grid gap-4 sm:grid-cols-2">
            <FormField label="Guardian name" error={errors.guardianName?.message} {...register('guardianName')} />
            <FormField label="Phone" inputMode="tel" error={errors.phone?.message} {...register('phone')} />
            <FormField label="Email" type="email" error={errors.email?.message} {...register('email')} />
          </div>
        </div>
        <div className="form-section tone-green space-y-4">
          <h3 className="text-sm font-bold text-ink">Notes and documents</h3>
          <TextareaField label="Notes (optional)" {...register('notes')} />
          <FileUploader value={docs} onChange={setDocs} label="Application documents" />
        </div>
      </form>
    </Modal>
  )
}
