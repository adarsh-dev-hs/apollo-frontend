import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { Link, useParams } from 'react-router-dom'
import { api, actions, lookup, db } from '@/mocks/api'
import { PageHeader, StatCard, SpecNote, KeyValue } from '@/components/common/page'
import { DataTable, FilterBar, type Column } from '@/components/common/data-table'
import { StatusBadge, Pill, FlagChip } from '@/components/common/indicators'
import { ReasonDialog } from '@/components/common/reason-dialog'
import { DemoCredentials } from '@/components/common/DemoCredentials'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Checkbox } from '@/components/ui/checkbox'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Label } from '@/components/ui/label'
import { Skeleton } from '@/components/ui/skeleton'
import { Progress } from '@/components/ui/progress'
import { toast } from 'sonner'
import { fmtDate, inr, CORRECTION_REASONS, titleCase } from '@/lib/format'
import type { ShiftAttendance, Timesheet } from '@/types'
import { MapPin, MapPinOff, WifiOff, Send, Wrench, Layers } from 'lucide-react'

export function Attendance() {
  const qc = useQueryClient()
  const [state, setState] = useState('all')
  const [selected, setSelected] = useState<string[]>([])
  const [resolveOf, setResolveOf] = useState<string | null>(null)
  const [bulkOpen, setBulkOpen] = useState(false)
  const { data, isLoading, error, refetch } = useQuery({ queryKey: ['attendance', { state }], queryFn: () => api.attendance(state === 'all' ? {} : { state }) })

  const resolve = useMutation({
    mutationFn: (reason: string) => actions.resolveAttendanceException(resolveOf!, 'full_shift', reason),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['attendance'] }); toast.success('Exception resolved. It is audited because it changes billable hours.') },
  })
  const bulk = useMutation({
    mutationFn: (reason: string) => actions.bulkResolveExceptions(selected, reason),
    onSuccess: (n) => { qc.invalidateQueries({ queryKey: ['attendance'] }); setSelected([]); toast.success(`${n} exceptions resolved from a systemic cause.`) },
  })

  const exceptions = data?.filter((a) => a.state === 'exception') ?? []

  const columns: Column<ShiftAttendance>[] = [
    {
      key: 'sel', header: '',
      cell: (a) => a.state === 'exception' ? (
        <Checkbox
          checked={selected.includes(a.id)}
          onCheckedChange={(v) => setSelected((s) => (v ? [...s, a.id] : s.filter((x) => x !== a.id)))}
          onClick={(e) => e.stopPropagation()}
        />
      ) : null,
    },
    { key: 'date', header: 'Shift', cell: (a) => (<div><p className="text-sm">{fmtDate(a.shiftDate)}</p><p className="text-muted-foreground text-xs">{a.expectedStart}–{a.expectedEnd}</p></div>) },
    { key: 'cand', header: 'Expected', cell: (a) => <Link to={`/candidates/${a.candidateId}`} className="text-sm font-medium hover:underline" onClick={(e) => e.stopPropagation()}>{lookup.candidateName(a.candidateId)}</Link> },
    { key: 'client', header: 'Client', cell: (a) => <span className="text-sm">{lookup.clientName(a.clientId)}</span> },
    {
      key: 'in', header: 'Checked in',
      cell: (a) => (
        <div className="flex items-center gap-1.5">
          <span className="text-sm tabular-nums">{a.checkedInAt ?? '—'}</span>
          {a.wasOfflineSync && <WifiOff className="text-muted-foreground size-3.5" />}
        </div>
      ),
    },
    { key: 'out', header: 'Checked out', cell: (a) => <span className="text-sm tabular-nums">{a.checkedOutAt ?? '—'}</span> },
    {
      key: 'loc', header: 'Location',
      cell: (a) =>
        a.locationFlag === 'within_expected' ? <span className="text-muted-foreground inline-flex items-center gap-1 text-xs"><MapPin className="size-3.5" /> Within</span>
        : a.locationFlag === 'outside_expected' ? <FlagChip>Away from the expected site</FlagChip>
        : <span className="text-muted-foreground inline-flex items-center gap-1 text-xs"><MapPinOff className="size-3.5" /> Unknown</span>,
    },
    { key: 'hrs', header: 'Hours', cell: (a) => <span className="text-sm tabular-nums">{a.hours || '—'}</span> },
    { key: 'state', header: 'State', cell: (a) => <div className="flex items-center gap-2"><StatusBadge status={a.state} />{a.exceptionKind && <Pill tone="warning">{a.exceptionKind.replace(/_/g, ' ')}</Pill>}</div> },
    {
      key: 'act', header: '',
      cell: (a) => a.state === 'exception' ? <Button size="sm" variant="outline" onClick={(e) => { e.stopPropagation(); setResolveOf(a.id) }}><Wrench className="size-3.5" /> Resolve</Button> : null,
    },
  ]

  return (
    <>
      <PageHeader
        title="Shift attendance"
        description="Built from app check-ins — there is no other route. The location stamp is recorded and not enforced; geo-fencing enforcement arrives with workforce operations."
      />
      <div className="mb-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard label="Checked out" value={data?.filter((a) => a.state === 'checked_out').length ?? '—'} tone="success" />
        <StatCard label="Exceptions open" value={exceptions.length} tone={exceptions.length ? 'warning' : 'default'} hint="Must be resolved before a timesheet is compiled" />
        <StatCard label="No shows" value={data?.filter((a) => a.state === 'no_show').length ?? '—'} tone="danger" hint="Distinguishable from a missing check-in" />
        <StatCard label="Offline syncs" value={data?.filter((a) => a.wasOfflineSync).length ?? '—'} hint="Original timestamp preserved, not the sync time" />
      </div>
      <FilterBar>
        <Select value={state} onValueChange={setState}>
          <SelectTrigger size="sm" className="w-[180px]"><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Any state</SelectItem>
            {['expected', 'checked_in', 'checked_out', 'no_show', 'exception', 'resolved'].map((s) => <SelectItem key={s} value={s}>{s.replace(/_/g, ' ')}</SelectItem>)}
          </SelectContent>
        </Select>
        {selected.length > 0 && (
          <Button size="sm" onClick={() => setBulkOpen(true)}>
            <Layers className="size-3.5" /> Bulk resolve {selected.length}
          </Button>
        )}
      </FilterBar>
      <DataTable rows={data?.slice(0, 40)} columns={columns} loading={isLoading} error={error} onRetry={refetch} emptyTitle="No attendance records match" emptyBody="Shifts appear here once a candidate accepts them in the app." dense />
      <SpecNote>
        A missed check-out does not silently become a full shift or a zero shift — it is resolved explicitly, with
        a reason, and audited. A systemic cause such as an app outage can be resolved in bulk.
      </SpecNote>

      <ReasonDialog
        open={!!resolveOf} onOpenChange={(v) => !v && setResolveOf(null)}
        title="Resolve this exception"
        description="Resolution changes billable hours, so it requires a reason and is attributed."
        reasons={CORRECTION_REASONS} confirmLabel="Resolve as a full shift"
        onConfirm={async (reason) => { await resolve.mutateAsync(reason) }}
      />
      <ReasonDialog
        open={bulkOpen} onOpenChange={setBulkOpen}
        title={`Bulk resolve ${selected.length} exceptions`}
        description="Use this when one cause explains all of them — an app outage, for instance."
        reasons={CORRECTION_REASONS} confirmLabel="Resolve all"
        onConfirm={async (reason) => { await bulk.mutateAsync(reason) }}
      />
    </>
  )
}

export function Timesheets() {
  const [state, setState] = useState('all')
  const { data, isLoading, error, refetch } = useQuery({ queryKey: ['timesheets', { state }], queryFn: () => api.timesheets(state === 'all' ? {} : { state }) })

  const columns: Column<Timesheet>[] = [
    { key: 'ref', header: 'Timesheet', cell: (t) => (<div><p className="font-mono text-xs">{t.reference}</p><p className="text-muted-foreground text-xs">{fmtDate(t.periodStart)} – {fmtDate(t.periodEnd)}</p></div>) },
    { key: 'client', header: 'Client · site', cell: (t) => (<div><p className="text-sm">{lookup.clientName(t.clientId)}</p><p className="text-muted-foreground text-xs">{lookup.location(t.locationId)?.name.split('—')[1]?.trim()}</p></div>) },
    { key: 'hrs', header: 'Hours', cell: (t) => <span className="tabular-nums">{t.totalHours}</span> },
    { key: 'val', header: 'Value', cell: (t) => <span className="tabular-nums">{inr(t.totalValue)}</span> },
    {
      key: 'window', header: 'Approval window',
      cell: (t) => {
        if (!t.sentForApprovalAt || ['approved', 'invoiced'].includes(t.state)) return <span className="text-muted-foreground text-sm">—</span>
        const elapsed = Math.round((Date.now() - new Date(t.sentForApprovalAt).getTime()) / 86400000)
        const left = (t.approvalWindowDays ?? 14) - elapsed
        return (
          <div className="w-32">
            <p className={left <= 2 ? 'text-[var(--warning)] text-xs font-medium' : 'text-xs'}>
              {left > 0 ? `${left}d before deemed` : 'Window expired'}
            </p>
            <Progress value={Math.min((elapsed / (t.approvalWindowDays ?? 14)) * 100, 100)} className="mt-1 h-1" />
            <p className="text-muted-foreground mt-0.5 text-[10px]">{t.approvalWindowSource === 'client' ? 'client configured' : 'platform default'}</p>
          </div>
        )
      },
    },
    { key: 'exc', header: '', cell: (t) => t.hasUnresolvedExceptions ? <FlagChip>Unresolved exceptions</FlagChip> : null },
    { key: 'state', header: 'State', cell: (t) => <StatusBadge status={t.state} /> },
  ]

  return (
    <>
      <PageHeader
        title="Timesheets"
        description="Compiled from resolved attendance and priced against the contract version in force. Billing invoices against an approved timesheet, never against raw attendance."
      />
      <div className="mb-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard label="Awaiting client approval" value={data?.filter((t) => t.state === 'sent_for_approval').length ?? '—'} tone="warning" />
        <StatCard label="Approved" value={data?.filter((t) => t.state === 'approved').length ?? '—'} tone="success" />
        <StatCard label="Deemed approved" value={data?.filter((t) => t.state === 'deemed_approved').length ?? '—'} hint="As valid an invoice input as an explicit approval" />
        <StatCard label="Queried" value={data?.filter((t) => t.state === 'queried').length ?? '—'} tone="danger" hint="A queried line routes back without blocking the rest" />
      </div>
      <FilterBar>
        <Select value={state} onValueChange={setState}>
          <SelectTrigger size="sm" className="w-[200px]"><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Any state</SelectItem>
            {['building', 'built', 'sent_for_approval', 'approved', 'deemed_approved', 'queried', 'invoiced'].map((s) => <SelectItem key={s} value={s}>{s.replace(/_/g, ' ')}</SelectItem>)}
          </SelectContent>
        </Select>
      </FilterBar>
      <DataTable rows={data} columns={columns} loading={isLoading} error={error} onRetry={refetch} rowHref={(t) => `/timesheets/${t.id}`} emptyTitle="No timesheets match" emptyBody="Timesheets compile from resolved attendance for a period." />
      <SpecNote>
        The deemed countdown is visible before it expires, so finance can chase. A client with no configured
        window falls back to the platform default, so an unconfigured client never stalls invoicing.
      </SpecNote>
    </>
  )
}

export function TimesheetDetail() {
  const { id = '' } = useParams()
  const qc = useQueryClient()
  const { data: t, isLoading } = useQuery({ queryKey: ['timesheet', id], queryFn: () => api.timesheet(id) })
  const [sendOpen, setSendOpen] = useState(false)
  const [recipient, setRecipient] = useState('')

  const send = useMutation({
    mutationFn: () => actions.sendTimesheetForApproval(id, recipient),
    onSuccess: (res) => {
      qc.invalidateQueries({ queryKey: ['timesheet', id] }); qc.invalidateQueries({ queryKey: ['timesheets'] })
      setSendOpen(false)
      toast.success('Sent for client approval', { description: `Open /l/${res.link.token} to approve as the client would. The deemed countdown starts now.` })
    },
    onError: (e) => toast.error((e as Error).message),
  })

  if (isLoading) return <Skeleton className="h-64" />
  if (!t) return <p className="text-muted-foreground">Timesheet not found.</p>
  const contacts = db.clientContacts.filter((c) => c.clientId === t.clientId)

  return (
    <>
      <PageHeader
        breadcrumb={[{ label: 'Timesheets', to: '/timesheets' }, { label: t.reference }]}
        title={`${lookup.clientName(t.clientId)} · ${fmtDate(t.periodStart)} – ${fmtDate(t.periodEnd)}`}
        badge={<StatusBadge status={t.state} />}
        actions={t.state === 'built' ? <Button size="sm" onClick={() => setSendOpen(true)}><Send className="size-3.5" /> Send for approval</Button> : undefined}
      />
      <div className="mb-5 grid gap-3 md:grid-cols-4">
        <StatCard label="Shifts" value={t.lines.length} />
        <StatCard label="Hours" value={t.totalHours} />
        <StatCard label="Value" value={inr(t.totalValue)} hint="Priced against the contract version in force" />
        <StatCard
          label="Approval"
          value={t.approvedByRecipient ?? (t.deemedAt ? 'Deemed' : 'Pending')}
          tone={t.approvedAt || t.deemedAt ? 'success' : 'warning'}
          hint={t.deemedAt ? `${t.approvalWindowDays}-day window · ${t.approvalWindowSource === 'client' ? 'client set' : 'platform default'}` : undefined}
        />
      </div>

      {t.hasUnresolvedExceptions && (
        <Card className="border-[var(--warning)]/40 mb-4">
          <CardContent className="flex items-center gap-3 pt-6">
            <FlagChip>Unresolved exceptions</FlagChip>
            <p className="text-muted-foreground text-sm">This timesheet cannot be sent for approval until every attendance exception in the period is resolved.</p>
            <Button size="sm" variant="outline" asChild className="ml-auto"><Link to="/attendance">Resolve them</Link></Button>
          </CardContent>
        </Card>
      )}

      <Card>
        <CardHeader><CardTitle className="text-sm">Lines</CardTitle></CardHeader>
        <CardContent>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="text-muted-foreground border-b text-left text-xs">
                <tr><th className="py-2">Candidate</th><th>Date</th><th>Hours</th><th>Rate</th><th className="text-right">Value</th><th /></tr>
              </thead>
              <tbody>
                {t.lines.map((l) => (
                  <tr key={l.id} className="border-b last:border-0">
                    <td className="py-2">{lookup.candidateName(l.candidateId)}</td>
                    <td>{fmtDate(l.shiftDate)}</td>
                    <td className="tabular-nums">{l.hours}</td>
                    <td className="tabular-nums">{inr(Math.round(l.rate / 8))}/h</td>
                    <td className="text-right tabular-nums">{inr(l.value)}</td>
                    <td className="pl-3">{l.hasException && <Pill tone="warning">Exception</Pill>}{l.queryReason && <Pill tone="danger">Queried</Pill>}</td>
                  </tr>
                ))}
              </tbody>
              <tfoot>
                <tr className="font-medium"><td className="py-2.5" colSpan={4}>Total</td><td className="text-right tabular-nums">{inr(t.totalValue)}</td><td /></tr>
              </tfoot>
            </table>
          </div>
          <SpecNote>
            A correction after approval requires the timesheet to be reissued, not silently amended — the approved
            version is the evidence an invoice is defended by.
          </SpecNote>
        </CardContent>
      </Card>

      <Dialog open={sendOpen} onOpenChange={setSendOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Send for client approval</DialogTitle>
            <DialogDescription>Issues an A13 timesheet approval link. The deemed-approval countdown starts when the link is sent, not when the timesheet was built.</DialogDescription>
          </DialogHeader>
          <div className="space-y-3">
            <div className="space-y-1.5">
              <Label>Recipient</Label>
              <Select value={recipient} onValueChange={setRecipient}>
                <SelectTrigger className="w-full"><SelectValue placeholder="Who approves timesheets at this client?" /></SelectTrigger>
                <SelectContent>{contacts.map((c) => <SelectItem key={c.id} value={c.id}>{c.fullName} — {c.roleTitle}</SelectItem>)}</SelectContent>
              </Select>
            </div>
            <DemoCredentials
              rows={[{ label: 'Recipient', value: contacts[0]?.fullName ?? 'Ravi Subramanian' }]}
              note="After sending, the link appears in the client link log. Open it to approve as the hospital contact would — or leave it and watch the deemed-approval window count down."
            />
          </div>
          <DialogFooter>
            <Button variant="ghost" onClick={() => setSendOpen(false)}>Cancel</Button>
            <Button onClick={() => send.mutate()} disabled={!recipient || send.isPending}>Issue link</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  )
}

void KeyValue
void titleCase
