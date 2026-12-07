import { Button } from '@/components/ui/Button'
import { Modal } from './Modal'

export function ConfirmDialog({ open, title, message, confirmLabel = 'Delete', onConfirm, onCancel }: { open: boolean; title: string; message: string; confirmLabel?: string; onConfirm: () => void; onCancel: () => void }) {
  return (
    <Modal open={open} onClose={onCancel} title={title} size="sm" footer={<><Button variant="secondary" onClick={onCancel}>Cancel</Button><Button variant="danger" onClick={onConfirm}>{confirmLabel}</Button></>}>
      <p className="text-sm text-muted">{message}</p>
    </Modal>
  )
}
