import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { Link, useParams } from 'react-router-dom'
import { api, actions, lookup } from '@/mocks/api'
import { PageHeader, StatCard, SpecNote, KeyValue } from '@/components/common/page'
import { DataTable, FilterBar, type Column } from '@/components/common/data-table'
import { StatusBadge, Pill, FlagChip } from '@/components/common/indicators'
import { ReasonDialog } from '@/components/common/reason-dialog'
import { ActivityTrail } from '@/components/common/activity-trail'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Progress } from '@/components/ui/progress'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Skeleton } from '@/components/ui/skeleton'
import { toast } from 'sonner'
import { fmtDate, inr, DROPOUT_REASONS, titleCase } from '@/lib/format'
import type { Placement, TrialEvent } from '@/types'
import { UserMinus, ShieldCheck, CheckCircle2, Clock, AlertTriangle } from 'lucide-react'

export function Placements() {
  const qc = useQueryClient()
  const [state, setState] = useState('all')
  const [dropOf, setDropOf] = useState<string | null>(null)
  const { data, isLoading, error, refetch } = useQuery({ queryKey: ['placements', { state }], queryFn: () => api.placements(state === 'all' ? {} : { state }) })
  const drop = useMutation({
    mutationFn: (reason: string) => actions.recordDropOut(dropOf!, 'left_early', reason),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['placements'] }); qc.invalidateQueries({ queryKey: ['board'] }); toast.success('Drop-out recorded. The position returned to open and no retention record means no permanent invoice.') },
  })

  const columns: Column<Placement>[] = [
    {
      key: 'cand', header: 'Candidate',
      cell: (p) => (
        <div className="min-w-[160px]">
          <Link to={`/candidates/${p.candidateId}`} className="font-medium hover:underline" onClick={(e) => e.stopPropagation()}>{lookup.candidateName(p.candidateId)}</Link>
          <p className="text-muted-foreground font-mono text-xs">{p.reference}</p>
        </div>
      ),
    },
    { key: 'client', header: 'Client · site', cell: (p) => (<div><p className="text-sm">{lookup.clientName(p.clientId)}</p><p className="text-muted-foreground text-xs">{lookup.location(p.locationId)?.name.split('—')[1]?.trim()}</p></div>) },
    { key: 'line', header: 'Service line', cell: (p) => <Pill tone="muted">{titleCase(p.serviceLine)}</Pill> },
    { key: 'join', header: 'Joined', cell: (p) => <span className="text-sm">{p.joiningDate ? fmtDate(p.joiningDate) : <span className="text-muted-foreground">Not yet</span>}</span> },
    {
      key: 'day', header: 'Trial day',
      cell: (p) => (
        <div className="w-24">
          <p className="text-sm tabular-nums">Day {Math.min(p.trialDay, 90)}</p>
          <Progress value={Math.min((p.trialDay / 90) * 100, 100)} className="mt-1 h-1" />
        </div>
      ),
    },
    {
      key: 'next', header: 'Next check-in',
      cell: (p) => {
        const next = p.trialEvents.filter((e) => ['scheduled', 'due'].includes(e.state)).sort((a, b) => a.dayOffset - b.dayOffset)[0]
        return next ? <span className="text-sm">Day {next.dayOffset} · {next.audience}</span> : <span className="text-muted-foreground text-sm">—</span>
      },
    },
    {
      key: 'trigger', header: 'Billing trigger',
      cell: (p) => p.retentionRecord
        ? <div className="flex items-center gap-1.5"><CheckCircle2 className="size-3.5 text-[var(--success)]" /><span className="text-xs">{p.retentionRecord.basis === 'deemed' ? 'Deemed' : 'Acknowledged'}</span></div>
        : p.state === 'in_trial' && p.trialDay >= 75
          ? <Pill tone="warning">Approaching day 90</Pill>
          : <span className="text-muted-foreground text-xs">—</span>,
    },
    { key: 'flags', header: '', cell: (p) => !p.hasLinkRecipient && p.state === 'in_trial' ? <FlagChip>No link recipient</FlagChip> : null },
    { key: 'state', header: 'State', cell: (p) => <StatusBadge status={p.state} /> },
    {
      key: 'act', header: '',
      cell: (p) => p.state === 'in_trial'
        ? <Button size="sm" variant="ghost" onClick={(e) => { e.stopPropagation(); setDropOf(p.id) }}><UserMinus className="size-3.5" /></Button>
        : null,
    },
  ]

  const noRecipient = data?.filter((p) => !p.hasLinkRecipient && p.state === 'in_trial').length ?? 0

  return (
    <>
      <PageHeader
        title="Placements"
        description="Every person in post, their trial day, and whether the billing trigger has fired. Finance can read this without recruiter permissions."
      />
      <div className="mb-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard label="In trial" value={data?.filter((p) => p.state === 'in_trial').length ?? '—'} />
        <StatCard label="Approaching day 90" value={data?.filter((p) => p.state === 'in_trial' && p.trialDay >= 75).length ?? '—'} tone="warning" hint="Visible to finance before the trigger fires" />
        <StatCard label="Without a link recipient" value={noRecipient} tone={noRecipient ? 'danger' : 'default'} hint="The day-90 answer would not be attributable" />
        <StatCard label="Trial survived" value={data?.filter((p) => p.state === 'trial_survived').length ?? '—'} tone="success" />
      </div>
      <FilterBar>
        <Select value={state} onValueChange={setState}>
          <SelectTrigger size="sm" className="w-[180px]"><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Any state</SelectItem>
            {['offered', 'in_trial', 'trial_survived', 'trial_ended', 'dropped_out'].map((s) => <SelectItem key={s} value={s}>{s.replace(/_/g, ' ')}</SelectItem>)}
          </SelectContent>
        </Select>
      </FilterBar>
      <DataTable rows={data} columns={columns} loading={isLoading} error={error} onRetry={refetch} rowHref={(p) => `/placements/${p.id}`} emptyTitle="No placements match" emptyBody="Confirm joining on an accepted offer to open a placement." />
      <SpecNote>
        Placements approaching day 90 without a designated client recipient are flagged, because the day-90
        acknowledgement must be timestamped against an identified person for the invoice to be defensible.
      </SpecNote>
      <ReasonDialog
        open={!!dropOf} onOpenChange={(v) => !v && setDropOf(null)} destructive
        title="Record a drop-out"
        description="The position returns to open on the requisition and the fill count decrements. A drop-out before day 90 means no retention record and therefore no permanent invoice."
        reasons={DROPOUT_REASONS} confirmLabel="Record drop-out"
        onConfirm={async (reason) => { await drop.mutateAsync(reason) }}
      />
    </>
  )
}

export function PlacementDetail() {
  const { id = '' } = useParams()
  const qc = useQueryClient()
  const { data: p, isLoading } = useQuery({ queryKey: ['placement', id], queryFn: () => api.placement(id) })
  const grant = useMutation({
    mutationFn: () => actions.grantPrivileging(id, new Date().toISOString().slice(0, 10)),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['placement', id] }); toast.success('Privileging granted. Council registration does not satisfy this step.') },
  })

  if (isLoading) return <Skeleton className="h-64" />
  if (!p) return <p className="text-muted-foreground">Placement not found.</p>

  const req = lookup.requisition(p.requisitionId)
  const isDoctor = req?.category === 'doctor'

  return (
    <>
      <PageHeader
        breadcrumb={[{ label: 'Placement', to: '/placements' }, { label: p.reference }]}
        title={lookup.candidateName(p.candidateId)}
        badge={<><StatusBadge status={p.state} /><Pill tone="muted">Day {Math.min(p.trialDay, 90)}</Pill></>}
        description={`${lookup.clientName(p.clientId)} · ${lookup.location(p.locationId)?.name} · joined ${fmtDate(p.joiningDate)}`}
      />

      <div className="mb-5 grid gap-3 md:grid-cols-4">
        <StatCard label="Trial day" value={Math.min(p.trialDay, 90)} hint="From the confirmed joining date" />
        <StatCard label="CTC" value={inr(p.ctc)} hint="Fixed on the offer at signature" />
        <StatCard label="Placement fee" value={inr(Math.round(p.ctc * 0.055))} hint="5.5% — held per contract, not a constant" />
        <StatCard
          label="Billing trigger"
          value={p.retentionRecord ? titleCase(p.retentionRecord.basis) : 'Pending'}
          tone={p.retentionRecord ? 'success' : 'warning'}
          hint={p.retentionRecord ? 'Immutable once written' : 'Fires at day 90'}
        />
      </div>

      <Tabs defaultValue="trial">
        <TabsList className="mb-4">
          <TabsTrigger value="trial">Trial check-ins</TabsTrigger>
          <TabsTrigger value="retention">Retention record</TabsTrigger>
          {isDoctor && <TabsTrigger value="privileging">Privileging</TabsTrigger>}
          <TabsTrigger value="activity">Activity</TabsTrigger>
        </TabsList>

        <TabsContent value="trial"><TrialTimeline events={p.trialEvents} /></TabsContent>

        <TabsContent value="retention">
          <Card><CardContent className="pt-6">
            {p.retentionRecord ? (
              <>
                <KeyValue items={[
                  { label: 'Outcome', value: <StatusBadge status={p.retentionRecord.outcome === 'retained' ? 'trial_survived' : 'trial_ended'} /> },
                  { label: 'Basis', value: <Pill tone={p.retentionRecord.basis === 'deemed' ? 'warning' : 'success'}>{titleCase(p.retentionRecord.basis)}</Pill> },
                  { label: 'Recipient', value: p.retentionRecord.recipientName ?? '—' },
                  { label: p.retentionRecord.basis === 'deemed' ? 'Deemed at' : 'Acknowledged at', value: fmtDate(p.retentionRecord.acknowledgedAt ?? p.retentionRecord.deemedAt) },
                  { label: 'Window applied', value: p.retentionRecord.deemedWindowDays ? `${p.retentionRecord.deemedWindowDays} days · ${p.retentionRecord.deemedWindowSource === 'client' ? 'client configured' : 'platform default'}` : '—' },
                  { label: 'Contract version', value: `v${p.retentionRecord.contractVersion} — snapshotted, not re-resolved` },
                ]} />
                <SpecNote>
                  The record is immutable once created and cannot be edited from any surface. It snapshots the
                  contract terms rather than referencing them, so a later amendment cannot change what the
                  invoice was justified by — this is what makes a billing query answerable years later.
                </SpecNote>
              </>
            ) : (
              <div className="text-sm">
                <p className="font-medium">No retention record yet</p>
                <p className="text-muted-foreground mt-1 leading-relaxed">
                  The day-90 client link produces it — either the recipient answers, or the per-client
                  deemed-confirmation window expires. Either path produces an auditable trigger record; the two are
                  visibly distinguished.
                </p>
                <div className="mt-3 flex items-center gap-2 text-xs">
                  <Clock className="size-3.5" /> {90 - Math.min(p.trialDay, 90)} days until day 90
                </div>
              </div>
            )}
          </CardContent></Card>
        </TabsContent>

        {isDoctor && (
          <TabsContent value="privileging">
            <Card><CardContent className="pt-6">
              <KeyValue items={[
                { label: 'State', value: <StatusBadge status={p.privileging?.state ?? 'not_required'} /> },
                { label: 'Granted from', value: fmtDate(p.privileging?.grantedFrom) },
                { label: 'Hospital', value: lookup.location(p.locationId)?.name },
              ]} />
              {p.privileging?.state === 'requested' && (
                <Button size="sm" className="mt-4" onClick={() => grant.mutate()}><ShieldCheck className="size-3.5" /> Record privileging granted</Button>
              )}
              <SpecNote>
                Privileging is held per placement and per hospital, not once per doctor. A doctor placement cannot
                be confirmed as joined until it is granted, and council registration in the candidate record does
                not satisfy it. Whether the platform raises and chases the request, or only records the outcome,
                is still open — today it records the outcome.
              </SpecNote>
            </CardContent></Card>
          </TabsContent>
        )}

        <TabsContent value="activity">
          <Card><CardContent className="pt-6"><ActivityTrail entityType="placement" entityId={id} /></CardContent></Card>
        </TabsContent>
      </Tabs>
    </>
  )
}

function TrialTimeline({ events }: { events: TrialEvent[] }) {
  const byDay = [0, 7, 30, 60, 90]
  return (
    <div className="space-y-4">
      {byDay.map((d) => {
        const evs = events.filter((e) => e.dayOffset === d)
        if (!evs.length) return null
        return (
          <Card key={d}>
            <CardHeader className="flex-row items-center gap-3 space-y-0">
              <span className="bg-primary/10 text-primary flex size-9 shrink-0 items-center justify-center rounded-full text-xs font-semibold">D{d}</span>
              <div>
                <CardTitle className="text-sm">Day {d} check-in</CardTitle>
                <p className="text-muted-foreground text-xs">
                  {d >= 30 ? 'Candidate side and client side' : 'Candidate side only'}
                  {d === 90 && ' · the only one that is a billing trigger'}
                </p>
              </div>
              {d === 90 && <Pill tone="info" className="ml-auto">Billing trigger</Pill>}
              {(d === 30 || d === 60) && <Pill tone="muted" className="ml-auto">Signal only</Pill>}
            </CardHeader>
            <CardContent>
              <div className="grid gap-3 md:grid-cols-2">
                {evs.map((e) => (
                  <div key={e.id} className="rounded-md border p-3">
                    <div className="mb-2 flex items-center justify-between gap-2">
                      <span className="text-xs font-medium">{titleCase(e.audience)} side</span>
                      <div className="flex items-center gap-1.5">
                        {e.flagged && <AlertTriangle className="size-3.5 text-destructive" />}
                        <StatusBadge status={e.state} />
                      </div>
                    </div>
                    <p className="text-muted-foreground text-xs">Due {fmtDate(e.dueOn)}</p>
                    {e.answers && (
                      <dl className="mt-2.5 space-y-1">
                        {Object.entries(e.answers).map(([k, v]) => (
                          <div key={k} className="flex items-baseline justify-between gap-3">
                            <dt className="text-muted-foreground text-xs">{k}</dt>
                            <dd className={v.startsWith('No') || v.startsWith('Concerns') ? 'text-destructive text-xs font-medium' : 'text-xs'}>{v}</dd>
                          </div>
                        ))}
                      </dl>
                    )}
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        )
      })}
      <SpecNote>
        Question sets differ by candidate category and by care setting — a home healthcare placement has no
        preceptor and no accommodation, so those questions are not asked. A negative answer on salary
        timeliness or accommodation escalates rather than being logged silently.
      </SpecNote>
    </div>
  )
}

export function Trial() {
  const { data, isLoading } = useQuery({ queryKey: ['placements', {}], queryFn: () => api.placements({}) })
  const inTrial = data?.filter((p) => p.state === 'in_trial') ?? []
  const due = inTrial.flatMap((p) => p.trialEvents.filter((e) => e.state === 'due').map((e) => ({ p, e })))
  const missed = inTrial.flatMap((p) => p.trialEvents.filter((e) => e.state === 'missed').map((e) => ({ p, e })))
  const escalated = inTrial.flatMap((p) => p.trialEvents.filter((e) => e.state === 'escalated').map((e) => ({ p, e })))
  const day90 = inTrial.filter((p) => p.trialDay >= 75)

  return (
    <>
      <PageHeader title="Trial dashboard" description="Every placement in its trial period, with which check-ins are done, due or missed. A missed check-in is distinguishable from a not-yet-due one." />
      {isLoading ? <Skeleton className="h-48" /> : (
        <>
          <div className="mb-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <StatCard label="In trial" value={inTrial.length} />
            <StatCard label="Due today" value={due.length} tone={due.length ? 'warning' : 'default'} />
            <StatCard label="Escalated to a call" value={escalated.length} hint="Non-response escalates on a timer" />
            <StatCard label="Missed" value={missed.length} tone={missed.length ? 'danger' : 'default'} />
          </div>

          <Card className="mb-5">
            <CardHeader><CardTitle className="text-sm">Day-90 answers coming up</CardTitle></CardHeader>
            <CardContent>
              {day90.length ? (
                <div className="space-y-2">
                  {day90.map((p) => (
                    <div key={p.id} className="flex flex-wrap items-center gap-3 rounded-md border p-3">
                      <Link to={`/placements/${p.id}`} className="min-w-[150px] flex-1 font-medium hover:underline">{lookup.candidateName(p.candidateId)}</Link>
                      <span className="text-muted-foreground text-sm">{lookup.clientName(p.clientId)}</span>
                      <Pill tone="warning">Day {p.trialDay}</Pill>
                      {!p.hasLinkRecipient && <FlagChip>No designated recipient</FlagChip>}
                      <span className="ml-auto text-sm tabular-nums">{inr(Math.round(p.ctc * 0.055))} at stake</span>
                    </div>
                  ))}
                </div>
              ) : <p className="text-muted-foreground text-sm">Nothing within 15 days of day 90.</p>}
              <SpecNote>The day-90 pipeline is visible to finance ahead of the trigger firing, so revenue at risk is known before it becomes a surprise.</SpecNote>
            </CardContent>
          </Card>

          <Card>
            <CardHeader><CardTitle className="text-sm">Check-ins needing attention</CardTitle></CardHeader>
            <CardContent>
              {[...due, ...escalated, ...missed].length ? (
                <div className="space-y-2">
                  {[...due, ...escalated, ...missed].slice(0, 12).map(({ p, e }) => (
                    <div key={e.id} className="flex flex-wrap items-center gap-3 rounded-md border p-3">
                      <Link to={`/placements/${p.id}`} className="min-w-[140px] flex-1 font-medium hover:underline">{lookup.candidateName(p.candidateId)}</Link>
                      <Pill tone="muted">Day {e.dayOffset} · {e.audience}</Pill>
                      <span className="text-muted-foreground text-sm">Due {fmtDate(e.dueOn)}</span>
                      <StatusBadge status={e.state} />
                    </div>
                  ))}
                </div>
              ) : <p className="text-muted-foreground text-sm">Nothing due, escalated or missed.</p>}
            </CardContent>
          </Card>
        </>
      )}
    </>
  )
}
