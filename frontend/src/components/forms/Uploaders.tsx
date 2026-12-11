import { useRef } from 'react'
import { FileText, ImagePlus, Paperclip, X } from 'lucide-react'
import { Button } from '@/components/ui/Button'

const MAX_BYTES = 1_000_000 // keep demo localStorage small

export function ImageUploader({ value, onChange, label = 'Photograph' }: { value?: string; onChange: (dataUrl: string | undefined) => void; label?: string }) {
  const input = useRef<HTMLInputElement>(null)
  const pick = (file?: File) => {
    if (!file || !file.type.startsWith('image/') || file.size > MAX_BYTES) return
    const reader = new FileReader()
    reader.onload = () => onChange(String(reader.result))
    reader.readAsDataURL(file)
  }
  return (
    <div className="flex items-center gap-4">
      <div className="grid size-20 shrink-0 place-items-center overflow-hidden rounded-2xl border border-dashed border-royal-bright/50 bg-ice text-royal-ink">
        {value ? <img src={value} alt={`${label} preview`} className="size-full object-cover" /> : <ImagePlus className="size-6" aria-hidden />}
      </div>
      <div>
        <p className="text-sm font-semibold">{label}</p>
        <p className="mb-2 text-xs text-muted">JPG or PNG, up to 1 MB. Stored in this browser only.</p>
        <input ref={input} type="file" accept="image/*" className="sr-only" aria-label={`Upload ${label}`} onChange={(e) => pick(e.target.files?.[0])} />
        <div className="flex gap-2">
          <Button size="sm" variant="secondary" onClick={() => input.current?.click()}>{value ? 'Change' : 'Upload'}</Button>
          {value && <Button size="sm" variant="ghost" onClick={() => onChange(undefined)}>Remove</Button>}
        </div>
      </div>
    </div>
  )
}

export interface UploadedDoc { name: string; size: number }

/** Demo only: records file names and sizes, not file contents. */
export function FileUploader({ value, onChange, label = 'Documents' }: { value: UploadedDoc[]; onChange: (docs: UploadedDoc[]) => void; label?: string }) {
  const input = useRef<HTMLInputElement>(null)
  return (
    <div>
      <p className="text-sm font-semibold">{label}</p>
      <p className="mb-2 text-xs text-muted">Demo only: file names are saved, the files themselves are not uploaded anywhere.</p>
      <input ref={input} type="file" multiple className="sr-only" aria-label={`Add ${label}`} onChange={(e) => {
        const files = Array.from(e.target.files ?? []).map((f) => ({ name: f.name, size: f.size }))
        onChange([...value, ...files]); e.target.value = ''
      }} />
      <Button size="sm" variant="secondary" onClick={() => input.current?.click()}><Paperclip className="size-4" /> Add files</Button>
      {value.length > 0 && (
        <ul className="mt-3 space-y-1.5">
          {value.map((d, i) => (
            <li key={`${d.name}-${i}`} className="flex items-center gap-2 rounded-lg bg-ice px-3 py-2 text-sm">
              <FileText className="size-4 text-royal-ink" aria-hidden />
              <span className="min-w-0 flex-1 truncate">{d.name}</span>
              <span className="text-xs text-muted">{Math.max(1, Math.round(d.size / 1024))} KB</span>
              <button type="button" aria-label={`Remove ${d.name}`} onClick={() => onChange(value.filter((_, j) => j !== i))} className="text-muted hover:text-danger-ink"><X className="size-4" /></button>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
