import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { api, actions, lookup } from '@/mocks/api'
import { PageHeader, StatCard, SpecNote, KeyValue } from '@/components/common/page'
import { DataTable, type Column } from '@/components/common/data-table'
import { StatusBadge, Pill, FlagChip } from '@/components/common/indicators'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Progress } from '@/components/ui/progress'
import { toast } from 'sonner'
import { fmtDate, inr, inrCompact, titleCase } from '@/lib/format'
import type { AssociateProfile, PayrollCycle, WorkforceRequest } from '@/types'
import { Check, X, Lock, UserCheck } from 'lucide-react'

export function AssociateOnboarding() {
  const { data, isLoading } = useQuery({ queryKey: ['associates'], queryFn: api.associates })
  const blocked = data?.filter((a) => a.state !== 'verified' && a.state !== 'complete').length ?? 0
  return (
    <>
      <PageHeader
        title="Associate onboarding"
        description="The paperwork side of a shift worker joining. Payroll cannot run for an associate whose mandatory forms are incomplete — and blocked associates are visible before the pay run, not during it."
      />
      <div className="mb-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard label="Associates" value={data?.length ?? '—'} icon={UserCheck} />
        <StatCard label="Verified" value={data?.filter((a) => a.state === 'verified').length ?? '—'} tone="success" />
        <StatCard label="In progress" value={data?.filter((a) => a.state === 'in_progress').length ?? '—'} tone="warning" />
        <StatCard label="Would block payroll" value={blocked} tone={blocked ? 'danger' : 'default'} />
      </div>
      {isLoading ? <p className="text-muted-foreground text-sm">Loading…</p> : (
        <div className="grid gap-4 lg:grid-cols-2">
          {data?.map((a) => <AssociateCard key={a.id} a={a} />)}
        </div>
      )}
      <SpecNote>
        The associate profile builds on the candidate record rather than duplicating it. Each statutory form has
        its own completion state, not one overall flag, and a returned form tells the candidate exactly what to
        fix. Filing the forms with the authorities is explicitly not in scope.
      </SpecNote>
    </>
  )
}

function AssociateCard({ a }: { a: AssociateProfile }) {
  const done = a.forms.filter((f) => f.state === 'verified').length
  return (
    <Card>
      <CardHeader className="flex-row items-start justify-between gap-3 space-y-0">
        <div>
          <CardTitle className="text-sm">{lookup.candidateName(a.candidateId)}</CardTitle>
          <p className="text-muted-foreground mt-0.5 text-xs">Bank {a.bankMasked} · UAN {a.uan}</p>
        </div>
        <StatusBadge status={a.state} />
      </CardHeader>
      <CardContent>
        <Progress value={(done / a.forms.length) * 100} className="mb-3 h-1.5" />
        <p className="mb-2 text-xs font-semibold">Statutory forms</p>
        <div className="space-y-1.5">
          {a.forms.map((f) => (
            <div key={f.code} className="flex items-center justify-between gap-2 text-sm">
              <span>{f.name}</span>
              <div className="flex items-center gap-2">
                {f.returnedReason && <span className="text-destructive text-[11px]">{f.returnedReason}</span>}
                <StatusBadge status={f.state} />
              </div>
            </div>
          ))}
        </div>
        <p className="mt-4 mb-2 text-xs font-semibold">Document checklist</p>
        <div className="flex flex-wrap gap-1.5">
          {a.checklist.map((c) => (
            <Pill key={c.documentType} tone={c.state === 'accepted' ? 'success' : c.state === 'awaiting' ? 'warning' : 'muted'}>
              {c.documentType}{c.blocksPayroll && c.state !== 'accepted' ? ' · blocks payroll' : ''}
            </Pill>
          ))}
        </div>
        {a.missingMandatory.length > 0 && (
          <p className="text-destructive mt-3 text-xs">Missing mandatory: {a.missingMandatory.join(', ')}</p>
        )}
      </CardContent>
    </Card>
  )
}

export function WorkforceRequests() {
  const qc = useQueryClient()
  const { data, isLoading, error, refetch } = useQuery({ queryKey: ['workforceRequests'], queryFn: api.workforceRequests })
  const decide = useMutation({
    mutationFn: ({ id, ok }: { id: string; ok: boolean }) => actions.approveWorkforceRequest(id, ok, 'Effective date is retrospective'),
    onSuccess: (_r, v) => { qc.invalidateQueries({ queryKey: ['workforceRequests'] }); toast.success(v.ok ? 'Approved and applied from its effective date.' : 'Rejected with a reason.') },
    onError: (e) => toast.error((e as Error).message),
  })

  const columns: Column<WorkforceRequest>[] = [
    { key: 'type', header: 'Request', cell: (r) => (<div><p className="text-sm font-medium">{titleCase(r.requestType)}</p><p className="text-muted-foreground text-xs">{r.subjectName}</p></div>) },
    {
      key: 'change', header: 'What changes',
      cell: (r) => (
        <div className="flex items-center gap-2 text-sm">
          <span className="text-muted-foreground line-through">{r.beforeValue}</span>
          <span>→</span>
          <span className="font-medium">{r.afterValue}</span>
        </div>
      ),
    },
    { key: 'val', header: 'Value', cell: (r) => <span className="tabular-nums">{inr(r.valueAmount)}</span> },
    { key: 'by', header: 'Raised by', cell: (r) => (<div><p className="text-sm">{r.raisedBy}</p><p className="text-muted-foreground text-xs">{fmtDate(r.raisedAt)}</p></div>) },
    { key: 'state', header: 'State', cell: (r) => (<div className="flex flex-col gap-1"><StatusBadge status={r.state} />{r.rejectedReason && <span className="text-destructive text-[11px]">{r.rejectedReason}</span>}</div>) },
    {
      key: 'act', header: '',
      cell: (r) => r.state === 'submitted' ? (
        <div className="flex gap-1.5">
          <Button size="sm" onClick={() => decide.mutate({ id: r.id, ok: true })}><Check className="size-3.5" /> Approve</Button>
          <Button size="sm" variant="outline" onClick={() => decide.mutate({ id: r.id, ok: false })}><X className="size-3.5" /></Button>
        </div>
      ) : null,
    },
  ]

  return (
    <>
      <PageHeader
        title="Requests and approvals"
        description="One maker-checker engine behind every workforce change — salary revisions, advances, holds and releases. The raiser can never be the approver, and that is enforced in the service, not on this screen."
      />
      <div className="mb-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard label="Awaiting approval" value={data?.filter((r) => r.state === 'submitted').length ?? '—'} tone="warning" />
        <StatCard label="Approved" value={data?.filter((r) => ['approved', 'applied'].includes(r.state)).length ?? '—'} tone="success" />
        <StatCard label="Rejected" value={data?.filter((r) => r.state === 'rejected').length ?? '—'} />
        <StatCard label="Value in flight" value={inrCompact(data?.filter((r) => r.state === 'submitted').reduce((a, r) => a + r.valueAmount, 0) ?? 0)} />
      </div>
      <DataTable rows={data} columns={columns} loading={isLoading} error={error} onRetry={refetch} emptyTitle="Nothing awaiting approval" emptyBody="Salary revisions, advances and holds all route through here." />
      <SpecNote>
        Try approving a request you raised — it refuses. A bulk revision produces one request per person, each
        individually auditable, and payroll reads only approved revisions. The same engine is reused for internal
        timesheet approval in Phase 7.
      </SpecNote>
    </>
  )
}

export function Payroll() {
  const { data, isLoading } = useQuery({ queryKey: ['payrollCycles'], queryFn: api.payrollCycles })
  const { data: associates } = useQuery({ queryKey: ['associates'], queryFn: api.associates })
  const blocked = associates?.filter((a) => a.state === 'not_started' || a.missingMandatory.length > 0) ?? []

  const columns: Column<PayrollCycle>[] = [
    { key: 'period', header: 'Period', cell: (c) => <span className="text-sm">{fmtDate(c.periodStart)} – {fmtDate(c.periodEnd)}</span> },
    { key: 'n', header: 'Associates', cell: (c) => <span className="tabular-nums">{c.associateCount}</span> },
    { key: 'blocked', header: 'Blocked', cell: (c) => c.blockedCount ? <Pill tone="danger">{c.blockedCount}</Pill> : <span className="text-muted-foreground text-sm">0</span> },
    { key: 'gross', header: 'Gross', cell: (c) => <span className="tabular-nums">{c.grossTotal ? inr(c.grossTotal) : '—'}</span> },
    { key: 'net', header: 'Net', cell: (c) => <span className="tabular-nums">{c.netTotal ? inr(c.netTotal) : '—'}</span> },
    { key: 'state', header: 'State', cell: (c) => <StatusBadge status={c.state} /> },
    {
      key: 'act', header: '',
      cell: (c) => c.state === 'open' ? (
        <Button size="sm" disabled={c.blockedCount > 0} title={c.blockedCount ? 'Blocked associates must be resolved first' : undefined}>
          <Lock className="size-3.5" /> Lock inputs
        </Button>
      ) : null,
    },
  ]

  return (
    <>
      <PageHeader
        title="Payroll"
        description="Inputs assembled from approved timesheets, approved salary revisions, advances and holds — then sent to a third-party engine. The platform does not calculate pay, and no engine has been chosen yet."
      />
      <div className="mb-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard label="Open cycle" value={data?.find((c) => c.state === 'open') ? '1' : '0'} />
        <StatCard label="Associates in scope" value={data?.find((c) => c.state === 'open')?.associateCount ?? '—'} />
        <StatCard label="Blocked from the run" value={blocked.length} tone={blocked.length ? 'danger' : 'default'} hint="Incomplete onboarding" />
        <StatCard label="Last cycle net" value={inrCompact(data?.find((c) => c.state === 'closed')?.netTotal ?? 0)} tone="success" />
      </div>
      <DataTable rows={data} columns={columns} loading={isLoading} emptyTitle="No cycles" emptyBody="Open a pay period to begin." />

      {blocked.length > 0 && (
        <Card className="border-destructive/40 mt-5">
          <CardHeader className="flex-row items-center gap-2 space-y-0">
            <FlagChip>Blocked from the next pay run</FlagChip>
          </CardHeader>
          <CardContent>
            <div className="space-y-2">
              {blocked.map((a) => (
                <div key={a.id} className="flex flex-wrap items-center justify-between gap-3 rounded-md border p-3">
                  <span className="text-sm font-medium">{lookup.candidateName(a.candidateId)}</span>
                  <span className="text-muted-foreground text-xs">
                    {a.missingMandatory.length ? `Missing ${a.missingMandatory.join(', ')}` : 'Onboarding not started'}
                  </span>
                  <StatusBadge status={a.state} />
                </div>
              ))}
            </div>
            <SpecNote>A cycle cannot be locked while associates are blocked on incomplete onboarding. An override requires approval and is audited.</SpecNote>
          </CardContent>
        </Card>
      )}

      <Card className="mt-5">
        <CardHeader><CardTitle className="text-sm">Engine configuration</CardTitle></CardHeader>
        <CardContent>
          <KeyValue items={[
            { label: 'Engine', value: <Pill tone="warning">Not chosen — Hirecraft or PayBooks</Pill> },
            { label: 'Cycle frequency', value: 'Monthly · cut-off on the 25th' },
            { label: 'Field mapping', value: 'Configuration — changing the engine changes a mapping, not the platform' },
            { label: 'Statutory rates', value: 'Configuration — updatable without a release' },
            { label: 'Statutory filing', value: 'Explicitly not in scope — reports and challans are produced, filing is somebody else’s job' },
          ]} />
          <SpecNote>
            Payroll sits last, behind associate onboarding, workforce operations and the fuller timesheet. It is the
            item most exposed to everything upstream, and until it ships payroll runs by hand — which caps how many
            shift workers Apollo can take on.
          </SpecNote>
        </CardContent>
      </Card>
    </>
  )
}
