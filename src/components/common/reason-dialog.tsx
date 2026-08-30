import { useState } from 'react'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Textarea } from '@/components/ui/textarea'
import { DemoCredentials } from './DemoCredentials'

/**
 * Five actions in this platform require a structured reason from a configured
 * list. One component, so they all behave identically.
 */
export function ReasonDialog({
  open, onOpenChange, title, description, reasons, confirmLabel = 'Confirm',
  destructive, onConfirm, required = true, demoNote,
}: {
  open: boolean
  onOpenChange: (v: boolean) => void
  title: string
  description?: string
  reasons: string[]
  confirmLabel?: string
  destructive?: boolean
  onConfirm: (reason: string, note: string) => Promise<void> | void
  required?: boolean
  demoNote?: string
}) {
  const [reason, setReason] = useState('')
  const [note, setNote] = useState('')
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState<string | null>(null)

  const submit = async () => {
    if (required && !reason) { setErr('A reason is required. Pick one from the configured list.'); return }
    setBusy(true); setErr(null)
    try {
      await onConfirm(reason, note)
      onOpenChange(false); setReason(''); setNote('')
    } catch (e) { setErr((e as Error).message) } finally { setBusy(false) }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
          {description && <DialogDescription>{description}</DialogDescription>}
        </DialogHeader>
        <div className="space-y-3">
          <div className="space-y-1.5">
            <Label>Reason {required && <span className="text-destructive">*</span>}</Label>
            <Select value={reason} onValueChange={(v) => { setReason(v); setErr(null) }}>
              <SelectTrigger className="w-full"><SelectValue placeholder="Pick a reason from the configured list" /></SelectTrigger>
              <SelectContent>
                {reasons.map((r) => <SelectItem key={r} value={r}>{r}</SelectItem>)}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-1.5">
            <Label>Note <span className="text-muted-foreground font-normal">(optional)</span></Label>
            <Textarea value={note} onChange={(e) => setNote(e.target.value)} rows={2} placeholder="Anything the next person should know" />
          </div>
          {err && <p className="text-destructive text-sm">{err}</p>}
          <DemoCredentials
            title="What to enter"
            rows={[{ label: 'Reason', value: reasons[0], hint: 'or any option in the list' }, { label: 'Note', value: 'Confirmed on the morning call', hint: 'free text, optional' }]}
            note={demoNote ?? 'The reason is stored as a structured code, not free text — that is what makes it reportable in the drop-out and stage-loss reports.'}
          />
        </div>
        <DialogFooter>
          <Button variant="ghost" onClick={() => onOpenChange(false)}>Cancel</Button>
          <Button variant={destructive ? 'destructive' : 'default'} onClick={submit} disabled={busy}>
            {busy ? 'Working…' : confirmLabel}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
