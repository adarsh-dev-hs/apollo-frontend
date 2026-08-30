import { useState } from 'react'
import { Link, NavLink, Navigate, Outlet, useNavigate } from 'react-router-dom'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { portalApi, portalLogin, portalLogout, portalSession, PORTAL_DEMO, lookup, db } from '@/mocks/api'
import { PageHeader, StatCard, SpecNote, KeyValue } from '@/components/common/page'
import { DataTable, type Column } from '@/components/common/data-table'
import { StatusBadge, Pill } from '@/components/common/indicators'
import { DemoCredentials } from '@/components/common/DemoCredentials'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { toast } from 'sonner'
import { cn } from '@/lib/utils'
import { fmtDate, inr, titleCase, CATEGORY_LABEL } from '@/lib/format'
import type { Invoice, Requisition, Timesheet } from '@/types'
import { AlertCircle, Building2, LogOut, Plus, FileDown } from 'lucide-react'

const NAV = [
  { to: '/portal/requisitions', label: 'My requisitions' },
  { to: '/portal/shortlists', label: 'Shortlists' },
  { to: '/portal/timesheets', label: 'Timesheets' },
  { to: '/portal/invoices', label: 'Invoices' },
]

export function PortalShell() {
  const nav = useNavigate()
  if (!portalSession()) return <Navigate to="/portal" replace />
  const client = lookup.client(portalSession() ?? '')

  return (
    <div className="flex min-h-dvh flex-col">
      <header className="bg-background/95 sticky top-0 z-40 flex h-14 items-center gap-4 border-b px-4 backdrop-blur md:px-6">
        <span className="flex items-center gap-2">
          <span className="bg-primary text-primary-foreground flex size-7 items-center justify-center rounded-md text-xs font-bold">A</span>
          <span className="text-sm font-semibold">Apollo · Client portal</span>
        </span>
        <nav className="hidden gap-1 md:flex">
          {NAV.map((n) => (
            <NavLink key={n.to} to={n.to} className={({ isActive }) => cn('rounded-md px-3 py-1.5 text-sm transition-colors', isActive ? 'bg-accent font-medium' : 'text-muted-foreground hover:text-foreground')}>
              {n.label}
            </NavLink>
          ))}
        </nav>
        <div className="ml-auto flex items-center gap-2">
          <span className="text-muted-foreground hidden text-sm sm:inline">{client?.tradingName}</span>
          <Button variant="ghost" size="sm" onClick={() => { portalLogout(); nav('/portal') }}><LogOut className="size-4" /></Button>
        </div>
      </header>
      <nav className="flex gap-1 overflow-x-auto border-b px-4 py-2 md:hidden">
        {NAV.map((n) => (
          <NavLink key={n.to} to={n.to} className={({ isActive }) => cn('shrink-0 rounded-md px-3 py-1.5 text-sm', isActive ? 'bg-accent font-medium' : 'text-muted-foreground')}>{n.label}</NavLink>
        ))}
      </nav>
      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-6 md:px-6"><Outlet /></main>
    </div>
  )
}

export function PortalLogin() {
  const nav = useNavigate()
  const [email, setEmail] = useState(PORTAL_DEMO.email)
  const [password, setPassword] = useState(PORTAL_DEMO.password)
  const [err, setErr] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)

  const submit = async (e: React.FormEvent) => {
    e.preventDefault(); setBusy(true); setErr(null)
    try { await portalLogin(email, password); nav('/portal/requisitions') }
    catch (ex) { setErr((ex as Error).message) } finally { setBusy(false) }
  }

  return (
    <div className="flex min-h-dvh items-center justify-center px-5 py-10">
      <div className="w-full max-w-md">
        <div className="mb-7 flex items-center gap-2.5">
          <span className="bg-primary text-primary-foreground flex size-9 items-center justify-center rounded-lg text-sm font-bold">A</span>
          <div>
            <p className="font-semibold leading-tight">Apollo Client Portal</p>
            <p className="text-muted-foreground text-xs">For hospitals and home healthcare providers</p>
          </div>
        </div>
        <h1 className="text-2xl font-semibold tracking-tight">Sign in</h1>
        <p className="text-muted-foreground mt-1 text-sm">
          Raise vacancies, review shortlists, approve timesheets and download invoices.
        </p>
        <form onSubmit={submit} className="mt-6 space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="pe">Email address</Label>
            <Input id="pe" type="email" value={email} onChange={(e) => setEmail(e.target.value)} />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="pp">Password</Label>
            <Input id="pp" type="password" value={password} onChange={(e) => setPassword(e.target.value)} />
          </div>
          {err && <Alert variant="destructive"><AlertCircle className="size-4" /><AlertDescription>{err}</AlertDescription></Alert>}
          <Button type="submit" className="w-full" disabled={busy}>{busy ? 'Signing in…' : 'Sign in'}</Button>
        </form>
        <DemoCredentials
          className="mt-5" tone="key"
          rows={[{ label: 'Email', value: PORTAL_DEMO.email }, { label: 'Password', value: PORTAL_DEMO.password }]}
          note="The portal is a Phase 6 deliverable and no client specification exists for it — everything here is derived from the capability name. Clients who never sign in keep using the one-time links; both routes stay open."
        />
        <div className="mt-5 flex gap-2">
          <Button variant="outline" size="sm" asChild className="flex-1"><Link to="/l">Client link pages</Link></Button>
          <Button variant="outline" size="sm" asChild className="flex-1"><Link to="/login">Ops console</Link></Button>
        </div>
      </div>
    </div>
  )
}

export function PortalRequisitions() {
  const { data, isLoading, error, refetch } = useQuery({ queryKey: ['portal.requisitions'], queryFn: portalApi.requisitions })
  const columns: Column<Requisition>[] = [
    { key: 'ref', header: 'Reference', cell: (r) => <span className="font-mono text-xs">{r.reference}</span> },
    { key: 'role', header: 'Role', cell: (r) => <span className="font-medium">{r.roleTitle}</span> },
    { key: 'cat', header: 'Category', cell: (r) => <Pill tone="info">{CATEGORY_LABEL[r.category]}</Pill> },
    { key: 'site', header: 'Site', cell: (r) => <span className="text-sm">{lookup.location(r.locationId)?.name.split('—')[1]?.trim()}</span> },
    { key: 'pos', header: 'Filled', cell: (r) => <span className="tabular-nums">{r.positionsFilled} of {r.positionsRequested}</span> },
    { key: 'age', header: 'Days open', cell: (r) => <span className="tabular-nums">{r.daysAged}d</span> },
    { key: 'status', header: 'Status', cell: (r) => <StatusBadge status={r.status} /> },
  ]
  return (
    <>
      <PageHeader
        title="My requisitions"
        description="Everything you have asked Apollo for, and how far it has got."
        actions={<Button size="sm" asChild><Link to="/portal/requisitions/new"><Plus className="size-4" /> Raise a vacancy</Link></Button>}
      />
      <div className="mb-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard label="Open" value={data?.filter((r) => !['closed', 'filled'].includes(r.status)).length ?? '—'} />
        <StatCard label="Positions still open" value={data?.reduce((a, r) => a + (r.positionsRequested - r.positionsFilled), 0) ?? '—'} />
        <StatCard label="Filled" value={data?.filter((r) => r.status === 'filled').length ?? '—'} tone="success" />
        <StatCard label="Awaiting information from you" value={data?.filter((r) => r.status === 'awaiting_client').length ?? '—'} tone="warning" />
      </div>
      <DataTable rows={data} columns={columns} loading={isLoading} error={error} onRetry={refetch} emptyTitle="Nothing raised yet" emptyBody="Raise your first vacancy and Apollo will start sourcing." />
      <SpecNote>
        Age matches the rule Apollo uses internally, excluding any days the requisition was on hold. You see a
        client-appropriate status — internal notes and recruiter reasoning are never exposed here.
      </SpecNote>
    </>
  )
}

export function PortalRaiseRequisition() {
  const nav = useNavigate()
  const qc = useQueryClient()
  const clientId = portalSession()!
  const locs = db.locations.filter((l) => l.clientId === clientId)
  const [locationId, setLocationId] = useState('')
  const [roleTitle, setRoleTitle] = useState('')
  const [positions, setPositions] = useState('2')
  const [category, setCategory] = useState('nurse')
  const [notes, setNotes] = useState('')

  const create = useMutation({
    mutationFn: () => portalApi.raiseRequisition({
      locationId, roleTitle, positionsRequested: Number(positions),
      category: category as 'nurse' | 'doctor' | 'allied_health',
      rateReference: `${roleTitle} · portal`, serviceLine: 'contractual', attributes: {},
    }),
    onSuccess: (r) => {
      qc.invalidateQueries({ queryKey: ['portal.requisitions'] }); qc.invalidateQueries({ queryKey: ['board'] })
      toast.success(`Raised ${r.reference}`, { description: 'Apollo has it. It arrives on their board marked as coming from the portal.' })
      nav('/portal/requisitions')
    },
  })

  return (
    <>
      <PageHeader breadcrumb={[{ label: 'My requisitions', to: '/portal/requisitions' }, { label: 'Raise a vacancy' }]} title="Raise a vacancy" description="This produces exactly the same record as sending Apollo an email — only faster, and complete first time." />
      <div className="grid gap-5 lg:grid-cols-[1fr_320px]">
        <Card><CardContent className="space-y-4 pt-6">
          <div className="space-y-1.5">
            <Label>Which of your sites?</Label>
            <Select value={locationId} onValueChange={setLocationId}>
              <SelectTrigger className="w-full"><SelectValue placeholder="Pick a site" /></SelectTrigger>
              <SelectContent>{locs.map((l) => <SelectItem key={l.id} value={l.id}>{l.name}</SelectItem>)}</SelectContent>
            </Select>
            <p className="text-muted-foreground text-xs">You only see sites you are assigned to.</p>
          </div>
          <div className="grid gap-4 sm:grid-cols-3">
            <div className="space-y-1.5 sm:col-span-2">
              <Label>Role</Label>
              <Input value={roleTitle} onChange={(e) => setRoleTitle(e.target.value)} placeholder="e.g. ICU Nurse" />
            </div>
            <div className="space-y-1.5">
              <Label>How many?</Label>
              <Input type="number" min={1} value={positions} onChange={(e) => setPositions(e.target.value)} />
            </div>
          </div>
          <div className="space-y-1.5">
            <Label>Category</Label>
            <Select value={category} onValueChange={setCategory}>
              <SelectTrigger className="w-full"><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="nurse">Nurse</SelectItem>
                <SelectItem value="doctor">Doctor</SelectItem>
                <SelectItem value="allied_health">Allied health</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-1.5">
            <Label>Anything else Apollo should know</Label>
            <Textarea rows={3} value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Shift pattern, start date, specific experience" />
          </div>
          <Button onClick={() => create.mutate()} disabled={!locationId || !roleTitle || create.isPending}>
            {create.isPending ? 'Sending…' : 'Send to Apollo'}
          </Button>
        </CardContent></Card>
        <DemoCredentials
          rows={[{ label: 'Site', value: locs[0]?.name.split('—')[1]?.trim() ?? 'Greams Road' }, { label: 'Role', value: 'ICU Nurse' }, { label: 'How many', value: '3' }]}
          note="Completeness is checked here at submit, which is why the portal is the highest-quality intake channel — Apollo rarely has to chase a portal requisition for missing fields. Switching this channel on is configuration in the demand module, not a schema change."
        />
      </div>
    </>
  )
}

export function PortalShortlists() {
  const qc = useQueryClient()
  const { data, isLoading } = useQuery({ queryKey: ['portal.shortlists'], queryFn: portalApi.shortlists })
  const respond = useMutation({
    mutationFn: ({ id, r }: { id: string; r: Record<string, { response: string; reason?: string }> }) => portalApi.respondToShortlist(id, r),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['portal.shortlists'] }); toast.success('Response sent to Apollo.') },
  })

  return (
    <>
      <PageHeader title="Shortlists" description="Candidates Apollo has put forward. Exactly the same decisions as the one-time link, with a bit more room." />
      {isLoading ? <p className="text-muted-foreground text-sm">Loading…</p> : (
        <div className="space-y-4">
          {data?.map((sl) => {
            const req = lookup.requisition(sl.requisitionId)
            return (
              <Card key={sl.id}>
                <CardHeader className="flex-row items-center justify-between gap-3 space-y-0">
                  <div>
                    <CardTitle className="text-sm">{req?.roleTitle}</CardTitle>
                    <p className="text-muted-foreground text-xs">{req?.reference} · {sl.entries.length} candidates</p>
                  </div>
                  <StatusBadge status={sl.state} />
                </CardHeader>
                <CardContent>
                  <div className="space-y-2">
                    {sl.entries.map((e) => {
                      const c = lookup.candidate(e.candidateId)!
                      return (
                        <div key={e.candidateId} className="flex flex-wrap items-center gap-3 rounded-md border p-3">
                          <div className="min-w-[160px] flex-1">
                            <p className="text-sm font-medium">{c.fullName}</p>
                            <p className="text-muted-foreground text-xs">{c.experienceYears}y · {Object.values(c.attributes).join(' · ')} · {c.city}</p>
                          </div>
                          {e.clientResponse ? (
                            <div className="flex items-center gap-2">
                              <StatusBadge status={e.clientResponse} />
                              {e.clientReason && <span className="text-muted-foreground text-xs italic">{e.clientReason}</span>}
                            </div>
                          ) : (
                            <div className="flex gap-1.5">
                              <Button size="sm" onClick={() => respond.mutate({ id: sl.id, r: { [e.candidateId]: { response: 'accepted' } } })}>Accept</Button>
                              <Button size="sm" variant="outline" onClick={() => respond.mutate({ id: sl.id, r: { [e.candidateId]: { response: 'interview_requested' } } })}>Interview</Button>
                              <Button size="sm" variant="ghost" onClick={() => respond.mutate({ id: sl.id, r: { [e.candidateId]: { response: 'rejected', reason: 'Insufficient experience for the acuity level' } } })}>Reject</Button>
                            </div>
                          )}
                        </div>
                      )
                    })}
                  </div>
                </CardContent>
              </Card>
            )
          })}
          {!data?.length && <Card><CardContent className="text-muted-foreground pt-6 text-sm">No shortlists waiting on you.</CardContent></Card>}
        </div>
      )}
      <SpecNote>Decisions write into the same selection record as the link version, and the reason list is the same configured taxonomy Apollo uses internally.</SpecNote>
    </>
  )
}

export function PortalTimesheets() {
  const qc = useQueryClient()
  const { data, isLoading, error, refetch } = useQuery({ queryKey: ['portal.timesheets'], queryFn: portalApi.timesheets })
  const approve = useMutation({
    mutationFn: (id: string) => portalApi.approveTimesheet(id, 'approve'),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['portal.timesheets'] }); toast.success('Approved. Apollo can now invoice for this period.') },
  })
  const columns: Column<Timesheet>[] = [
    { key: 'period', header: 'Period', cell: (t) => <span className="text-sm">{fmtDate(t.periodStart)} – {fmtDate(t.periodEnd)}</span> },
    { key: 'site', header: 'Site', cell: (t) => <span className="text-sm">{lookup.location(t.locationId)?.name.split('—')[1]?.trim()}</span> },
    { key: 'hrs', header: 'Hours', cell: (t) => <span className="tabular-nums">{t.totalHours}</span> },
    { key: 'val', header: 'Value', cell: (t) => <span className="tabular-nums">{inr(t.totalValue)}</span> },
    { key: 'state', header: 'Status', cell: (t) => <StatusBadge status={t.state} /> },
    {
      key: 'act', header: '',
      cell: (t) => t.state === 'sent_for_approval'
        ? <div className="flex gap-1.5"><Button size="sm" onClick={() => approve.mutate(t.id)}>Approve</Button><Button size="sm" variant="outline">Query</Button></div>
        : null,
    },
  ]
  return (
    <>
      <PageHeader title="Timesheets" description="Approve the periods your staff worked. If you do not respond, the timesheet is treated as approved after the window your contract sets." />
      <DataTable rows={data} columns={columns} loading={isLoading} error={error} onRetry={refetch} emptyTitle="Nothing awaiting approval" emptyBody="Timesheets appear here once Apollo compiles a period." />
      <SpecNote>Approval sets the same state as the one-time link version, and the deemed-approval rule still applies if nobody responds. A queried line routes back to Apollo without holding up the rest.</SpecNote>
    </>
  )
}

export function PortalInvoices() {
  const { data, isLoading, error, refetch } = useQuery({ queryKey: ['portal.invoices'], queryFn: portalApi.invoices })
  const { data: contract } = useQuery({ queryKey: ['portal.contract'], queryFn: portalApi.contract })
  const columns: Column<Invoice>[] = [
    { key: 'ref', header: 'Invoice', cell: (i) => <span className="font-mono text-xs">{i.reference}</span> },
    { key: 'type', header: 'Type', cell: (i) => <Pill tone="muted">{titleCase(i.invoiceType)}</Pill> },
    { key: 'date', header: 'Raised', cell: (i) => <span className="text-sm">{fmtDate(i.raisedAt)}</span> },
    { key: 'total', header: 'Total', cell: (i) => <span className="font-medium tabular-nums">{inr(i.total)}</span> },
    { key: 'state', header: 'Status', cell: (i) => <StatusBadge status={i.state} /> },
    { key: 'dl', header: '', cell: () => <Button size="sm" variant="outline"><FileDown className="size-3.5" /> Download</Button> },
  ]
  return (
    <>
      <PageHeader title="Invoices" description="Your invoices and the commercial terms behind them." />
      <DataTable rows={data} columns={columns} loading={isLoading} error={error} onRetry={refetch} emptyTitle="No invoices yet" emptyBody="Invoices appear once a placement reaches day 90 or a timesheet is approved." />
      {contract && (
        <Card className="mt-5">
          <CardHeader className="flex-row items-center gap-2 space-y-0">
            <Building2 className="text-muted-foreground size-4" />
            <CardTitle className="text-sm">Your contract</CardTitle>
            <Pill tone="muted" className="ml-auto">Read-only</Pill>
          </CardHeader>
          <CardContent>
            <KeyValue items={[
              { label: 'Reference', value: contract.reference },
              { label: 'Term', value: `${fmtDate(contract.startsOn)} – ${fmtDate(contract.endsOn)}` },
              { label: 'Placement fee', value: `${contract.permanentFeePct}% of CTC` },
              { label: 'Guarantee period', value: `${contract.guaranteePeriodDays} days` },
              { label: 'Payment terms', value: `${contract.paymentTermsDays} days` },
            ]} />
            <SpecNote>Rate card and contract are visible but not editable — those stay with Apollo. Every download is logged for audit.</SpecNote>
          </CardContent>
        </Card>
      )}
    </>
  )
}
