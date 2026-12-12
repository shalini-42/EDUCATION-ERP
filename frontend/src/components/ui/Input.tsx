import { forwardRef, useId, type InputHTMLAttributes } from 'react'
import { cn } from '@/lib/utils'

export const Input = forwardRef<HTMLInputElement, InputHTMLAttributes<HTMLInputElement>>(
  ({ className, ...props }, ref) => (
    <input
      ref={ref}
      className={cn(
        'h-11 w-full rounded-xl border border-[#bdcae6] bg-field px-3.5 text-sm text-ink placeholder:text-muted/70 transition-colors',
        'hover:border-royal-bright/40 focus:border-royal-bright focus:bg-white focus:outline-none focus:ring-4 focus:ring-royal-bright/15',
        'aria-[invalid=true]:border-danger',
        className,
      )}
      {...props}
    />
  ),
)
Input.displayName = 'Input'

interface FormFieldProps extends InputHTMLAttributes<HTMLInputElement> {
  label: string
  error?: string
}
export const FormField = forwardRef<HTMLInputElement, FormFieldProps>(({ label, error, id, ...props }, ref) => {
  const auto = useId()
  const fieldId = id ?? auto
  return (
    <div className="space-y-1.5">
      <label htmlFor={fieldId} className="text-sm font-semibold text-ink">{label}</label>
      <Input ref={ref} id={fieldId} aria-invalid={!!error} aria-describedby={error ? `${fieldId}-err` : undefined} {...props} />
      {error && <p id={`${fieldId}-err`} role="alert" className="text-xs font-medium text-danger-ink">{error}</p>}
    </div>
  )
})
FormField.displayName = 'FormField'

import type { SelectHTMLAttributes, TextareaHTMLAttributes } from 'react'

const controlBase =
  'w-full rounded-xl border border-[#bdcae6] bg-field px-3.5 text-sm text-ink transition-colors hover:border-royal-bright/40 focus:border-royal-bright focus:bg-white focus:outline-none focus:ring-4 focus:ring-royal-bright/15 aria-[invalid=true]:border-danger'

function FieldShell({ id, label, error, children }: { id: string; label: string; error?: string; children: React.ReactNode }) {
  return (
    <div className="space-y-1.5">
      <label htmlFor={id} className="text-sm font-semibold text-ink">{label}</label>
      {children}
      {error && <p id={`${id}-err`} role="alert" className="text-xs font-medium text-danger-ink">{error}</p>}
    </div>
  )
}

interface SelectFieldProps extends SelectHTMLAttributes<HTMLSelectElement> { label: string; error?: string; options: { value: string; label: string }[]; placeholder?: string }
export const SelectField = forwardRef<HTMLSelectElement, SelectFieldProps>(({ label, error, options, placeholder, id, className, ...props }, ref) => {
  const auto = useId(); const fid = id ?? auto
  return (
    <FieldShell id={fid} label={label} error={error}>
      <select ref={ref} id={fid} aria-invalid={!!error} aria-describedby={error ? `${fid}-err` : undefined} className={cn(controlBase, 'h-11', className)} {...props}>
        {placeholder !== undefined && <option value="">{placeholder}</option>}
        {options.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
      </select>
    </FieldShell>
  )
})
SelectField.displayName = 'SelectField'

interface TextareaFieldProps extends TextareaHTMLAttributes<HTMLTextAreaElement> { label: string; error?: string }
export const TextareaField = forwardRef<HTMLTextAreaElement, TextareaFieldProps>(({ label, error, id, className, ...props }, ref) => {
  const auto = useId(); const fid = id ?? auto
  return (
    <FieldShell id={fid} label={label} error={error}>
      <textarea ref={ref} id={fid} rows={3} aria-invalid={!!error} className={cn(controlBase, 'py-2.5', className)} {...props} />
    </FieldShell>
  )
})
TextareaField.displayName = 'TextareaField'

/** Native date input styled as the shared DatePicker. */
export const DatePicker = forwardRef<HTMLInputElement, FormFieldProps>((props, ref) => <FormField ref={ref} type="date" {...props} />)
DatePicker.displayName = 'DatePicker'
