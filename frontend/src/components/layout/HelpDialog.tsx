import { Modal } from '@/components/dialogs/Modal'
import { Button } from '@/components/ui/Button'

export function HelpDialog({ open, onClose }: { open: boolean; onClose: () => void }) {
  return (
    <Modal open={open} onClose={onClose} size="md" title="Help and demo guide" footer={<Button onClick={onClose}>Close</Button>}>
      <div className="space-y-4 text-sm leading-6">
        <section><h3 className="font-bold text-royal-deep">What you are looking at</h3><p className="text-muted">EDUCORE ERP is a front-end demo. All data is sample data kept in this browser. There is no server, so nothing is shared, emailed, texted or paid.</p></section>
        <section><h3 className="font-bold text-royal-deep">Trying other roles</h3><p className="text-muted">Sign out from your profile menu, then choose another role on the sign-in screen. Each role sees its own menu and dashboard. This is demo sign-in only and is not secure authentication.</p></section>
        <section><h3 className="font-bold text-royal-deep">Starting over</h3><p className="text-muted">Settings, then General, has a Reset demo data button that restores the original sample data.</p></section>
        <section><h3 className="font-bold text-royal-deep">Keyboard tips</h3>
          <ul className="list-disc space-y-1 pl-5 text-muted"><li>Press Tab once on any page to reveal the Skip to main content link.</li><li>Press Escape to close dialogs, menus and the mobile navigation.</li><li>Tables that scroll sideways can be focused and scrolled with the arrow keys.</li></ul></section>
        <section><h3 className="font-bold text-royal-deep">Printing and exporting</h3><p className="text-muted">Reports offer Export CSV and Print. Receipts, report cards, salary slips and certificates open on their own page with a Print button.</p></section>
      </div>
    </Modal>
  )
}
