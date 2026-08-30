import { useState } from 'react'
import { useParams, Link, useLocation } from 'react-router-dom'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { api, actions, lookup, db } from '@/mocks/api'
import { PageHeader, KeyValue, SpecNote } from '@/components/common/page'
import { StatusBadge, AgeIndicator, Pill, ConfidenceMeter, FlagChip } from '@/components/common/indicators'
import { ActivityTrail } from '@/components/common/activity-trail'
import { ReasonDialog } from '@/components/common/reason-dialog'
import { DemoCredentials } from '@/components/common/DemoCredentials'
import { DataTable, type Column } from '@/components/common/data-table'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Progress } from '@/components/ui/progress'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from '@/components/ui/sheet'
import { Skeleton } from '@/components/ui/skeleton'
import { Textarea } from '@/components/ui/textarea'
import { Label } from '@/components/ui/label'
import { Input } from '@/components/ui/input'
import { toast } from 'sonner'
import {
  CATEGORY_LABEL, CHANNEL_LABEL, CLOSE_REASONS, HOLD_REASONS, fmtDate, fmtDateTime, titleCase, initials,
} from '@/lib/format'
import type { RankEntry, ShiftDemandLine } from '@/types'
import { Pause, Play, XCircle, UserPlus, Sparkles, Send, RefreshCw, ArrowUpDown, Mail } from 'lucide-react'

export default function RequisitionDetail() {
  const { id = '' } = useParams()
  const { pathname } = useLocation()
  const qc = useQueryClient()
  const tabFromUrl = pathname.endsWith('/ranking') ? 'ranking' : pathname.endsWith('/shortlist') ? 'shortlist' : 'overview'
  const { data: r, isLoading } = useQuery({ queryKey: ['requisition', id], queryFn: () => api.requisition(id) })
  const { data: users } = useQuery({ queryKey: ['users'], queryFn: api.users })
  const [holdOpen, setHoldOpen] = useState(false)
  const [closeOpen, setCloseOpen] = useState(false)
  const [allocOpen, setAllocOpen] = useState(false)

  const invalidate = () => {
    qc.invalidateQueries({ queryKey: ['requisition', id] })
    qc.invalidateQueries({ queryKey: ['board'] })
    qc.invalidateQueries({ queryKey: ['audit', 'requisition', id] })
    qc.invalidateQueries({ queryKey: ['summary'] })
  }

  const hold = useMutation({ mutationFn: (reason: string) => actions.holdRequisition(id, reason), onSuccess: () => { invalidate(); toast.success('Requisition held. The aging clock stopped.') } })
  const release = useMutation({ mutationFn: () => actions.releaseRequisition(id), onSuccess: () => { invalidate(); toast.success('Hold released. Aging resumed from where it stopped, not from zero.') } })
  const close = useMutation({ mutationFn: (reason: string) => actions.closeRequisition(id, reason), onSuccess: () => { invalidate(); toast.success('Requisition closed with a reason.') } })
  const setOwner = useMutation({ mutationFn: (uid: string) => actions.setOwner(id, uid), onSuccess: () => { invalidate(); toast.success('Owner set.') } })
  const allocate = useMutation({ mutationFn: (uid: string) => actions.allocate(id, uid), onSuccess: () => { invalidate(); setAllocOpen(false); toast.success('Allocation recorded — a record of the morning call, not a computed assignment.') } })
  const deallocate = useMutation({ mutationFn: (uid: string) => actions.deallocate(id, uid), onSuccess: () => { invalidate(); toast.success('Allocation removed. The historical record is preserved.') } })

  if (isLoading) return <div className="space-y-4"><Skeleton className="h-10 w-72" /><Skeleton className="h-48" /></div>
  if (!r) return <p className="text-muted-foreground">Requisition not found.</p>

  const recruiters = users?.filter((u) => u.roles.includes('recruiter')) ?? []

  return (
    <>
      <PageHeader
        breadcrumb={[{ label: 'Demand', to: '/board' }, { label: 'Requisitions', to: '/requisitions' }, { label: r.reference }]}
        title={r.roleTitle}
        badge={<><StatusBadge status={r.status} /><Pill tone="info">{CATEGORY_LABEL[r.category]}</Pill>{!r.rateMatched && <FlagChip>No rate card match</FlagChip>}</>}
        description={`${lookup.clientName(r.clientId)} · ${lookup.location(r.locationId)?.name} · ${r.serviceLine === 'permanent' ? 'Permanent placement' : 'Contractual staffing'}`}
        actions={
          <>
            {r.status === 'on_hold' ? (
              <Button variant="outline" size="sm" onClick={() => release.mutate()} disabled={release.isPending}><Play className="size-3.5" /> Release hold</Button>
            ) : (
              <Button variant="outline" size="sm" onClick={() => setHoldOpen(true)}><Pause className="size-3.5" /> Hold</Button>
            )}
            <Button variant="outline" size="sm" onClick={() => setAllocOpen(true)}><UserPlus className="size-3.5" /> Allocate</Button>
            <Button variant="outline" size="sm" onClick={() => setCloseOpen(true)}><XCircle className="size-3.5" /> Close</Button>
            <Button size="sm" asChild><Link to={`/requisitions/${id}/ranking`}><Sparkles className="size-3.5" /> Ranked candidates</Link></Button>
          </>
        }
      />

      <div className="mb-5 grid gap-3 md:grid-cols-4">
        <Card className="gap-0 py-4"><CardContent className="px-4">
          <p className="text-muted-foreground text-xs">Positions</p>
          <p className="mt-1 text-2xl font-semibold tabular-nums">{r.positionsRequested - r.positionsFilled}<span className="text-muted-foreground text-base font-normal"> open of {r.positionsRequested}</span></p>
          <Progress value={(r.positionsFilled / r.positionsRequested) * 100} className="mt-2 h-1.5" />
        </CardContent></Card>
        <Card className="gap-0 py-4"><CardContent className="px-4">
          <p className="text-muted-foreground text-xs">Days open</p>
          <p className="mt-1 text-2xl font-semibold"><AgeIndicator days={r.daysAged} heldDays={r.heldDays} /></p>
          <p className="text-muted-foreground mt-1 text-xs">{r.heldDays > 0 ? `${r.heldDays} held days excluded` : 'From first reaching complete'}</p>
        </CardContent></Card>
        <Card className="gap-0 py-4"><CardContent className="px-4">
          <p className="text-muted-foreground text-xs">Completeness</p>
          <p className="mt-1 text-2xl font-semibold tabular-nums">{r.completeness}%</p>
          {r.missingFields.length > 0 && <p className="text-[var(--warning)] mt-1 text-xs">Missing: {r.missingFields.join(', ')}</p>}
        </CardContent></Card>
        <Card className="gap-0 py-4"><CardContent className="px-4">
          <p className="text-muted-foreground text-xs">Owner</p>
          <div className="mt-1.5">
            <Select value={r.ownerId ?? ''} onValueChange={(v) => setOwner.mutate(v)}>
              <SelectTrigger size="sm" className="w-full"><SelectValue placeholder="Set an owner" /></SelectTrigger>
              <SelectContent>
                {users?.filter((u) => u.status === 'active').map((u) => <SelectItem key={u.id} value={u.id}>{u.fullName}</SelectItem>)}
              </SelectContent>
            </Select>
          </div>
          <p className="text-muted-foreground mt-1.5 text-xs">Active users only</p>
        </CardContent></Card>
      </div>

      <Tabs defaultValue={tabFromUrl} key={tabFromUrl}>
        <TabsList className="mb-4 flex-wrap">
          <TabsTrigger value="overview">Overview</TabsTrigger>
          <TabsTrigger value="source">Source</TabsTrigger>
          <TabsTrigger value="allocation">Allocation</TabsTrigger>
          {r.serviceLine === 'contractual' && <TabsTrigger value="shifts">Shift lines</TabsTrigger>}
          <TabsTrigger value="ranking">Ranking</TabsTrigger>
          <TabsTrigger value="shortlist">Shortlist</TabsTrigger>
          <TabsTrigger value="versions">Versions</TabsTrigger>
          <TabsTrigger value="activity">Activity</TabsTrigger>
        </TabsList>

        <TabsContent value="overview">
          <Card><CardContent className="pt-6">
            <KeyValue items={[
              { label: 'Client', value: <Link to={`/clients/${r.clientId}`} className="text-primary hover:underline">{lookup.clientName(r.clientId)}</Link> },
              { label: 'Site', value: lookup.location(r.locationId)?.name },
              { label: 'Department', value: lookup.department(r.departmentId)?.name ?? <span className="text-muted-foreground">None — home healthcare sites have no departments</span> },
              { label: 'Care setting', value: titleCase(r.careSetting) },
              { label: 'Service line', value: titleCase(r.serviceLine) },
              { label: 'Candidate category', value: CATEGORY_LABEL[r.category] },
              { label: 'Rate reference', value: <span className="flex items-center gap-2">{r.rateReference}{!r.rateMatched && <FlagChip>no match</FlagChip>}</span> },
              { label: r.serviceLine === 'permanent' ? 'Target join date' : 'Start date', value: fmtDate(r.targetJoinDate ?? r.startDate) },
            ]} />
            <div className="mt-6 border-t pt-5">
              <p className="mb-3 text-sm font-semibold">Category attributes</p>
              <div className="flex flex-wrap gap-2">
                {Object.entries(r.attributes).map(([k, v]) => (
                  <Pill key={k} tone="neutral">{titleCase(k)}: <strong className="ml-1">{v}</strong></Pill>
                ))}
              </div>
              <SpecNote>
                Selecting a category swaps this attribute set. There is one definition, owned by the candidate
                module and consumed here as configuration, so the requisition side and the candidate side cannot drift apart.
              </SpecNote>
            </div>
          </CardContent></Card>
        </TabsContent>

        <TabsContent value="source">
          <SourcePanel requisitionId={r.id} channel={r.sourceChannel} inboundId={r.inboundRecordId} createdBy={r.createdBy} createdAt={r.createdAt} />
        </TabsContent>

        <TabsContent value="allocation">
          <Card>
            <CardHeader><CardTitle className="text-sm">Owner and allocation</CardTitle></CardHeader>
            <CardContent>
              <div className="mb-4 flex flex-wrap gap-2">
                {r.allocatedRecruiterIds.length === 0 && <p className="text-muted-foreground text-sm">No recruiter allocated yet.</p>}
                {r.allocatedRecruiterIds.map((uid) => (
                  <span key={uid} className="bg-secondary flex items-center gap-2 rounded-full py-1 pr-1 pl-2.5 text-sm">
                    {lookup.userName(uid)}
                    <Button variant="ghost" size="icon" className="size-6" onClick={() => deallocate.mutate(uid)}>×</Button>
                  </span>
                ))}
              </div>
              <Button size="sm" variant="outline" onClick={() => setAllocOpen(true)}><UserPlus className="size-3.5" /> Allocate a recruiter</Button>

              <div className="mt-6 border-t pt-5">
                <p className="mb-3 text-sm font-semibold">Allocation history</p>
                <ol className="space-y-2.5">
                  {r.allocations.map((a) => (
                    <li key={a.id} className="flex items-center justify-between gap-3 text-sm">
                      <span>{lookup.userName(a.recruiterId)}</span>
                      <span className="text-muted-foreground text-xs">
                        {fmtDateTime(a.allocatedAt)} by {lookup.userName(a.allocatedBy)}
                        {a.removedAt && ` · removed ${fmtDateTime(a.removedAt)}`}
                      </span>
                    </li>
                  ))}
                  {!r.allocations.length && <p className="text-muted-foreground text-sm">Nothing recorded yet.</p>}
                </ol>
              </div>
              <SpecNote>
                Rows are only ever added. Removing an allocation preserves the historical record, because the
                drop-out and stage-loss reports attribute losses to whoever held the requisition at the time.
                Nothing here suggests, computes or optimises an allocation — that arrives with prioritisation in Phase 6.
              </SpecNote>
            </CardContent>
          </Card>
        </TabsContent>

        {r.serviceLine === 'contractual' && (
          <TabsContent value="shifts"><ShiftLines requisitionId={r.id} isHomeCare={r.careSetting === 'home_healthcare'} /></TabsContent>
        )}

        <TabsContent value="ranking"><RankingPanel requisitionId={r.id} /></TabsContent>
        <TabsContent value="shortlist"><ShortlistPanel requisitionId={r.id} clientId={r.clientId} /></TabsContent>

        <TabsContent value="versions">
          <Card><CardContent className="pt-6">
            <ol className="space-y-4">
              {r.versions.map((v) => (
                <li key={v.version} className="flex gap-4">
                  <Badge variant="outline" className="h-6 shrink-0">v{v.version}</Badge>
                  <div>
                    <p className="text-sm">{v.changedFields.length ? `Changed ${v.changedFields.join(', ')}` : 'Created'}</p>
                    <p className="text-muted-foreground text-xs">{fmtDateTime(v.createdAt)} · {v.createdBy} · {titleCase(v.changeSource)}</p>
                  </div>
                </li>
              ))}
            </ol>
            <SpecNote>Revision is a versioning event, not an edit. Every prior version stays retrievable, and a revision re-scores completeness against the revised field set.</SpecNote>
          </CardContent></Card>
        </TabsContent>

        <TabsContent value="activity">
          <Card><CardContent className="pt-6"><ActivityTrail entityType="requisition" entityId={r.id} /></CardContent></Card>
        </TabsContent>
      </Tabs>

      <ReasonDialog
        open={holdOpen} onOpenChange={setHoldOpen}
        title="Put this requisition on hold"
        description="Holding stops the aging clock. Releasing resumes it from where it stopped, not from zero."
        reasons={HOLD_REASONS} confirmLabel="Hold requisition" required={false}
        onConfirm={async (reason) => { await hold.mutateAsync(reason || 'Not stated') }}
        demoNote="Hold reason is optional. Close reason is mandatory — that asymmetry is deliberate, because close is irreversible and feeds the unfilled-requisition report."
      />
      <ReasonDialog
        open={closeOpen} onOpenChange={setCloseOpen}
        title="Close this requisition" destructive
        description="Close is available from any state and cannot be undone. A reason is required."
        reasons={CLOSE_REASONS} confirmLabel="Close requisition"
        onConfirm={async (reason) => { await close.mutateAsync(reason) }}
      />

      <Dialog open={allocOpen} onOpenChange={setAllocOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Allocate a recruiter</DialogTitle>
            <DialogDescription>Records the decision made on the daily morning call. The platform does not choose.</DialogDescription>
          </DialogHeader>
          <div className="space-y-2">
            {recruiters.map((u) => (
              <button
                key={u.id}
                onClick={() => allocate.mutate(u.id)}
                disabled={r.allocatedRecruiterIds.includes(u.id)}
                className="hover:bg-accent flex w-full items-center gap-3 rounded-md border px-3 py-2 text-left text-sm transition-colors disabled:opacity-40"
              >
                <span className="bg-secondary flex size-7 items-center justify-center rounded-full text-xs">{initials(u.fullName)}</span>
                <span className="flex-1">{u.fullName}</span>
                {u.isSiteResident && <Pill tone="muted">Site-resident</Pill>}
              </button>
            ))}
          </div>
          <DemoCredentials
            rows={[{ label: 'Try', value: 'Rakesh Iyer', hint: 'site-resident — captures verbal demand on the ward' }, { label: 'Or', value: 'Vikram Sethi', hint: 'floating recruiter' }]}
            note="Only users holding a recruiter role appear here. 15 of Apollo's 22 recruiters sit inside hospitals, which is why site attribution matters for reporting."
          />
        </DialogContent>
      </Dialog>
    </>
  )
}

function SourcePanel({ channel, inboundId, createdBy, createdAt }: { requisitionId: string; channel: string; inboundId?: string; createdBy: string; createdAt: string }) {
  const { data: inbound } = useQuery({ queryKey: ['inbound', {}], queryFn: () => api.inbound({}) })
  const rec = inbound?.find((i) => i.id === inboundId)
  return (
    <Card><CardContent className="pt-6">
      <KeyValue items={[
        { label: 'Arrived by', value: CHANNEL_LABEL[channel as keyof typeof CHANNEL_LABEL] },
        { label: 'Captured', value: `${fmtDateTime(createdAt)} · ${createdBy}` },
      ]} />
      <div className="mt-5">
        <p className="mb-2 text-sm font-semibold">Original message</p>
        {rec ? (
          <>
            <pre className="bg-muted max-h-72 overflow-auto rounded-md p-3.5 font-mono text-xs whitespace-pre-wrap">{rec.rawPayload}</pre>
            {rec.transcript && (
              <div className="mt-3">
                <p className="text-muted-foreground mb-1 text-xs">Transcript</p>
                <p className="bg-muted rounded-md p-3 text-sm italic">“{rec.transcript}”</p>
              </div>
            )}
          </>
        ) : (
          <p className="text-muted-foreground rounded-md border border-dashed p-4 text-sm">
            Captured verbally by a site-resident recruiter, so there is no inbound payload. Verbal capture is a
            normal path here, not an edge case — it is recorded with the capturing recruiter and completeness-scored
            identically to the parsed path.
          </p>
        )}
      </div>
      <SpecNote>The raw payload is retained forever, even after the requisition is created, so a disputed requirement can be traced back to exactly what the client sent.</SpecNote>
    </CardContent></Card>
  )
}

function ShiftLines({ requisitionId, isHomeCare }: { requisitionId: string; isHomeCare: boolean }) {
  const { data, isLoading } = useQuery({ queryKey: ['shiftLines', requisitionId], queryFn: () => api.shiftLines(requisitionId) })
  const columns: Column<ShiftDemandLine>[] = [
    { key: 'date', header: 'Date', cell: (s) => fmtDate(s.shiftDate) },
    { key: 'time', header: 'Times', cell: (s) => `${s.startsAt} – ${s.endsAt}` },
    { key: 'pos', header: 'Positions', cell: (s) => <span className="tabular-nums">{s.positionsFilled} / {s.positionsRequested}</span> },
    ...(isHomeCare ? [{ key: 'addr', header: 'Visit address', cell: (s: ShiftDemandLine) => <span className="text-sm">{s.visitAddress ?? '—'}</span> }] : []),
    { key: 'state', header: 'State', cell: (s) => <StatusBadge status={s.state} /> },
  ]
  return (
    <>
      <DataTable rows={data} columns={columns} loading={isLoading} emptyTitle="No shift lines yet" emptyBody="Apply a shift template to generate one demand line per shift." dense />
      {isHomeCare && <SpecNote>In home healthcare the workplace is a patient residence that changes between shifts, so the visit address sits on the shift line rather than the site. Who supplies the coordinate is still open.</SpecNote>}
    </>
  )
}

function RankingPanel({ requisitionId }: { requisitionId: string }) {
  const qc = useQueryClient()
  const { data: rs, isLoading } = useQuery({ queryKey: ['rankedSet', requisitionId], queryFn: () => api.rankedSet(requisitionId) })
  const [drawer, setDrawer] = useState<RankEntry | null>(null)
  const [overrideOf, setOverrideOf] = useState<RankEntry | null>(null)
  const regen = useMutation({ mutationFn: () => actions.regenerateRanking(requisitionId), onSuccess: () => { qc.invalidateQueries({ queryKey: ['rankedSet', requisitionId] }); toast.success('Ranked set regenerated. The previous set stays retrievable for audit.') } })
  const addTo = useMutation({ mutationFn: (cid: string) => actions.addToShortlist(requisitionId, cid, 'ranked_set'), onSuccess: () => { qc.invalidateQueries({ queryKey: ['shortlist', requisitionId] }); toast.success('Added to the shortlist draft.') } })

  if (isLoading) return <Skeleton className="h-64" />
  if (!rs)
    return (
      <Card><CardContent className="pt-6">
        <p className="text-sm font-medium">Ranking cannot run for this requisition yet</p>
        <p className="text-muted-foreground mt-1 text-sm">
          A ranked set needs the candidate category, credentials and availability all present. It fails visibly
          rather than ranking on a partial input set.
        </p>
      </CardContent></Card>
    )

  return (
    <>
      <Card>
        <CardHeader className="flex-row items-center justify-between gap-3 space-y-0">
          <div>
            <CardTitle className="text-sm">Ranked candidates</CardTitle>
            <p className="text-muted-foreground mt-0.5 text-xs">
              Generated {fmtDateTime(rs.generatedAt)} · weight set <code className="bg-muted rounded px-1">{rs.weightSetId}</code>
            </p>
          </div>
          <div className="flex items-center gap-2">
            {rs.state === 'stale' && <Pill tone="warning">Stale — requisition revised</Pill>}
            <Button variant="outline" size="sm" onClick={() => regen.mutate()} disabled={regen.isPending}>
              <RefreshCw className="size-3.5" /> Regenerate
            </Button>
          </div>
        </CardHeader>
        <CardContent>
          <ol className="space-y-2">
            {rs.entries.map((e) => {
              const c = lookup.candidate(e.candidateId)!
              return (
                <li key={e.candidateId} className="hover:bg-accent/40 flex flex-wrap items-center gap-3 rounded-md border p-3 transition-colors">
                  <span className="bg-primary/10 text-primary flex size-8 shrink-0 items-center justify-center rounded-full text-sm font-semibold tabular-nums">{e.rank}</span>
                  <div className="min-w-[150px] flex-1">
                    <Link to={`/candidates/${c.id}`} className="font-medium hover:underline">{c.fullName}</Link>
                    <p className="text-muted-foreground text-xs">{c.city} · {c.experienceYears}y · {Object.values(c.attributes).slice(0, 2).join(' · ')}</p>
                  </div>
                  <div className="w-24"><ConfidenceMeter value={c.availabilityConfidence} lastConfirmed={c.availabilityLastConfirmedAt} compact /></div>
                  <span className="text-sm tabular-nums">{(e.score * 100).toFixed(1)}</span>
                  {e.availabilityStale && <Pill tone="warning">Stale availability</Pill>}
                  {e.overridden && <Pill tone="info">Overridden</Pill>}
                  <div className="ml-auto flex gap-1.5">
                    <Button variant="ghost" size="sm" onClick={() => setDrawer(e)}>Why this rank</Button>
                    <Button variant="ghost" size="sm" onClick={() => setOverrideOf(e)}><ArrowUpDown className="size-3.5" /></Button>
                    <Button variant="outline" size="sm" onClick={() => addTo.mutate(e.candidateId)}>Shortlist</Button>
                  </div>
                </li>
              )
            })}
          </ol>
          <SpecNote>
            The rationale is produced as part of scoring, not reconstructed afterwards, and is defensible to a
            client without exposing the weight model itself. Where the clinical and communication rating is
            unpopulated its absence is stated rather than silently weighted at zero.
          </SpecNote>
        </CardContent>
      </Card>

      <Sheet open={!!drawer} onOpenChange={(v) => !v && setDrawer(null)}>
        <SheetContent className="w-full overflow-y-auto sm:max-w-md">
          {drawer && (
            <>
              <SheetHeader>
                <SheetTitle>Why rank {drawer.rank}</SheetTitle>
                <SheetDescription>{lookup.candidateName(drawer.candidateId)} · score {(drawer.score * 100).toFixed(1)}</SheetDescription>
              </SheetHeader>
              <div className="space-y-5 px-4 pb-6">
                <CriteriaList title="Meets" tone="success" items={drawer.met} />
                <CriteriaList title="Partly meets" tone="warning" items={drawer.partiallyMet} />
                <CriteriaList title="Does not meet" tone="danger" items={drawer.unmet} />
                <div className="rounded-md border p-3">
                  <p className="text-xs font-medium">Availability behind this rank</p>
                  <div className="mt-2"><ConfidenceMeter value={lookup.candidate(drawer.candidateId)!.availabilityConfidence} lastConfirmed={lookup.candidate(drawer.candidateId)!.availabilityLastConfirmedAt} /></div>
                  {drawer.availabilityStale && <p className="text-[var(--warning)] mt-2 text-xs">Ranked highly on stale availability — the staleness is stated rather than hidden.</p>}
                </div>
                <div className="text-muted-foreground rounded-md border border-dashed p-3 text-xs">
                  Clinical and communication rating: <strong>not populated</strong>. No producing system exists, so
                  it is excluded rather than weighted at zero.
                </div>
              </div>
            </>
          )}
        </SheetContent>
      </Sheet>

      <OverrideDialog entry={overrideOf} requisitionId={requisitionId} onClose={() => setOverrideOf(null)} />
    </>
  )
}

function CriteriaList({ title, items, tone }: { title: string; items: string[]; tone: 'success' | 'warning' | 'danger' }) {
  if (!items.length) return null
  const dot = tone === 'success' ? 'bg-[var(--success)]' : tone === 'warning' ? 'bg-[var(--warning)]' : 'bg-destructive'
  return (
    <div>
      <p className="mb-2 text-xs font-semibold">{title}</p>
      <ul className="space-y-1.5">
        {items.map((i) => (
          <li key={i} className="flex items-start gap-2 text-sm">
            <span className={`mt-1.5 size-1.5 shrink-0 rounded-full ${dot}`} />{i}
          </li>
        ))}
      </ul>
    </div>
  )
}

function OverrideDialog({ entry, requisitionId, onClose }: { entry: RankEntry | null; requisitionId: string; onClose: () => void }) {
  const qc = useQueryClient()
  const [toRank, setToRank] = useState('1')
  const [reason, setReason] = useState('')
  const [err, setErr] = useState<string | null>(null)
  const m = useMutation({
    mutationFn: () => actions.overrideRank(requisitionId, entry!.candidateId, Number(toRank), reason),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['rankedSet', requisitionId] }); onClose(); setReason(''); toast.success('Override recorded with its reason.') },
    onError: (e) => setErr((e as Error).message),
  })
  return (
    <Dialog open={!!entry} onOpenChange={(v) => !v && onClose()}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Override rank</DialogTitle>
          <DialogDescription>Move {entry && lookup.candidateName(entry.candidateId)} up or down. A reason is required, so override patterns stay analysable.</DialogDescription>
        </DialogHeader>
        <div className="space-y-3">
          <div className="space-y-1.5">
            <Label>Move to rank</Label>
            <Input type="number" min={1} value={toRank} onChange={(e) => setToRank(e.target.value)} className="w-28" />
          </div>
          <div className="space-y-1.5">
            <Label>Reason <span className="text-destructive">*</span></Label>
            <Textarea rows={2} value={reason} onChange={(e) => { setReason(e.target.value); setErr(null) }} placeholder="Why this candidate should sit higher or lower" />
          </div>
          {err && <p className="text-destructive text-sm">{err}</p>}
          <DemoCredentials
            rows={[{ label: 'Move to rank', value: '1' }, { label: 'Reason', value: 'Worked this unit before — client asked for her by name' }]}
            note="Overriding does not retrain anything. Release 1 applies a configured weight set; the overrides are the evidence that shapes the weighting specification."
          />
        </div>
        <DialogFooter>
          <Button variant="ghost" onClick={onClose}>Cancel</Button>
          <Button onClick={() => m.mutate()} disabled={m.isPending}>Apply override</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

function ShortlistPanel({ requisitionId, clientId }: { requisitionId: string; clientId: string }) {
  const qc = useQueryClient()
  const { data: sl, isLoading } = useQuery({ queryKey: ['shortlist', requisitionId], queryFn: () => api.shortlist(requisitionId) })
  const [submitOpen, setSubmitOpen] = useState(false)
  const [recipient, setRecipient] = useState('')
  const remove = useMutation({ mutationFn: (cid: string) => actions.removeFromShortlist(requisitionId, cid), onSuccess: () => qc.invalidateQueries({ queryKey: ['shortlist', requisitionId] }) })
  const submit = useMutation({
    mutationFn: () => actions.submitShortlist(requisitionId, recipient),
    onSuccess: (res) => {
      qc.invalidateQueries({ queryKey: ['shortlist', requisitionId] })
      qc.invalidateQueries({ queryKey: ['links'] })
      setSubmitOpen(false)
      toast.success('Shortlist submitted', { description: `A tokenised link was issued. Open it at /l/${res.link.token} to answer as the client.` })
    },
  })

  if (isLoading) return <Skeleton className="h-48" />

  return (
    <Card>
      <CardHeader className="flex-row items-center justify-between gap-3 space-y-0">
        <div>
          <CardTitle className="text-sm">Shortlist</CardTitle>
          <p className="text-muted-foreground mt-0.5 text-xs">{sl ? `${sl.entries.length} candidates · ${titleCase(sl.state)}` : 'Nothing added yet'}</p>
        </div>
        {sl && sl.state === 'draft' && sl.entries.length > 0 && (
          <Button size="sm" onClick={() => setSubmitOpen(true)}><Send className="size-3.5" /> Send to client</Button>
        )}
      </CardHeader>
      <CardContent>
        {!sl?.entries.length ? (
          <p className="text-muted-foreground text-sm">
            Tick candidates from the ranked list, or add one from search. Submission is an explicit act —
            nothing is auto-submitted to a client.
          </p>
        ) : (
          <ol className="space-y-2">
            {sl.entries.map((e) => (
              <li key={e.candidateId} className="flex flex-wrap items-center gap-3 rounded-md border p-3">
                <span className="text-muted-foreground w-5 text-sm tabular-nums">{e.position}</span>
                <Link to={`/candidates/${e.candidateId}`} className="flex-1 font-medium hover:underline">{lookup.candidateName(e.candidateId)}</Link>
                <Pill tone="muted">{e.addedFrom === 'search' ? 'Added from search' : 'From ranked set'}</Pill>
                {e.clientResponse && <StatusBadge status={e.clientResponse} />}
                {e.clientReason && <span className="text-muted-foreground text-xs italic">{e.clientReason}</span>}
                {sl.state === 'draft' && <Button variant="ghost" size="sm" onClick={() => remove.mutate(e.candidateId)}>Remove</Button>}
              </li>
            ))}
          </ol>
        )}
        <SpecNote>
          Submitting issues a tokenised link to an identified recipient. There is no client login until Phase 6,
          so this link is the entire client relationship — and the answer is timestamped against the person who gave it.
        </SpecNote>
      </CardContent>

      <Dialog open={submitOpen} onOpenChange={setSubmitOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Send shortlist to the client</DialogTitle>
            <DialogDescription>Issues a one-time link. The recipient needs no account and no password.</DialogDescription>
          </DialogHeader>
          <div className="space-y-3">
            <div className="space-y-1.5">
              <Label>Recipient</Label>
              <RecipientSelect clientId={clientId} value={recipient} onChange={setRecipient} />
            </div>
            <DemoCredentials
              rows={[{ label: 'Recipient', value: 'Latha Venkatesh', hint: 'Nursing Superintendent' }]}
              note="After sending, the link appears in the client link log and can be opened from there — or from the Client link pages entry in the profile menu — to answer as the hospital contact would."
            />
          </div>
          <DialogFooter>
            <Button variant="ghost" onClick={() => setSubmitOpen(false)}>Cancel</Button>
            <Button onClick={() => submit.mutate()} disabled={!recipient || submit.isPending}><Mail className="size-4" /> Issue link</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </Card>
  )
}

export function RecipientSelect({ clientId, value, onChange }: { clientId: string; value: string; onChange: (v: string) => void }) {
  const contacts = db.clientContacts.filter((c) => c.clientId === clientId)
  return (
    <Select value={value} onValueChange={onChange}>
      <SelectTrigger className="w-full"><SelectValue placeholder="Who at the client receives this?" /></SelectTrigger>
      <SelectContent>
        {contacts.map((c) => (
          <SelectItem key={c.id} value={c.id}>{c.fullName} — {c.roleTitle}</SelectItem>
        ))}
      </SelectContent>
    </Select>
  )
}
