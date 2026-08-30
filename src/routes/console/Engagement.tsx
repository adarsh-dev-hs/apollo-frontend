import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { Link } from 'react-router-dom'
import { api, actions, lookup } from '@/mocks/api'
import { PageHeader, StatCard, SpecNote } from '@/components/common/page'
import { DataTable, FilterBar, type Column } from '@/components/common/data-table'
import { StatusBadge, Pill, ConfidenceMeter } from '@/components/common/indicators'
import { DemoCredentials } from '@/components/common/DemoCredentials'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Switch } from '@/components/ui/switch'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Textarea } from '@/components/ui/textarea'
import { Label } from '@/components/ui/label'
import { Progress } from '@/components/ui/progress'
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { toast } from 'sonner'
import { fmtDateTime, fmtDate, inr, num, titleCase, CATEGORY_LABEL } from '@/lib/format'
import type { AvailabilityResponse, CadenceRun, Message, Segment, VoiceCall } from '@/types'
import { Check, X, Pencil, Play, Radio, MessageSquare, IndianRupee, AlertTriangle } from 'lucide-react'

export function CadenceSettings() {
  const qc = useQueryClient()
  const { data, isLoading } = useQuery({ queryKey: ['segments'], queryFn: api.segments })
  const toggle = useMutation({
    mutationFn: ({ id, on }: { id: string; on: boolean }) => actions.toggleSegment(id, on),
    onSuccess: (s) => { qc.invalidateQueries({ queryKey: ['segments'] }); toast.success(s.isEnabled ? `Cadence enabled — projected ${num(s.projectedMonthlyMessages)} messages a month` : 'Cadence disabled. Selection stops; history is kept.') },
  })

  const enabled = data?.filter((s) => s.isEnabled) ?? []
  const projected = enabled.reduce((a, s) => a + s.projectedMonthlyMessages, 0)
  const cost = enabled.reduce((a, s) => a + s.projectedMonthlyCost, 0)

  return (
    <>
      <PageHeader
        title="Contact schedules"
        description="Six segments — three candidate categories across two supply bases — each with its own cadence, question set, staleness threshold and decay schedule. Base B is contacted every three to four days across the whole base."
      />
      <div className="mb-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard label="Segments enabled" value={`${enabled.length} of ${data?.length ?? 6}`} icon={Radio} />
        <StatCard label="Projected messages / month" value={num(projected)} tone="warning" hint="Volume is a function of configuration" />
        <StatCard label="Projected cost / month" value={inr(cost)} icon={IndianRupee} hint="WhatsApp is billed per conversation" />
        <StatCard label="Candidates in scope" value={num(enabled.reduce((a, s) => a + s.candidateCount, 0))} />
      </div>

      <div className="mb-4 rounded-lg border border-dashed p-4">
        <div className="flex items-start gap-3">
          <AlertTriangle className="mt-0.5 size-4 shrink-0 text-[var(--warning)]" />
          <div>
            <p className="text-sm font-medium">The cost preview is shown before a cadence is enabled, not after</p>
            <p className="text-muted-foreground mt-1 text-xs leading-relaxed">
              Apollo has asked what the platform will cost to run; the answer depends on this configuration.
              If the shift pool is larger than assumed, per-conversation cost could exceed the build cost of the
              module that sends the messages. That is why the projection sits next to the toggle.
            </p>
          </div>
        </div>
      </div>

      {isLoading ? <p className="text-muted-foreground text-sm">Loading…</p> : (
        <div className="grid gap-4 lg:grid-cols-2">
          {data?.map((s) => <SegmentCard key={s.id} s={s} onToggle={(on) => toggle.mutate({ id: s.id, on })} />)}
        </div>
      )}
      <SpecNote>
        Cadence, delivery, response capture and the confidence reset form a closed loop — build any three of the
        four and none of them does anything useful. Opt-outs and frequency caps are applied at selection, not at send.
      </SpecNote>
    </>
  )
}

function SegmentCard({ s, onToggle }: { s: Segment; onToggle: (on: boolean) => void }) {
  return (
    <Card>
      <CardHeader className="flex-row items-start justify-between gap-3 space-y-0">
        <div>
          <CardTitle className="text-sm">{s.name}</CardTitle>
          <p className="text-muted-foreground mt-0.5 text-xs">{num(s.candidateCount)} candidates · {CATEGORY_LABEL[s.category]}</p>
        </div>
        <Switch checked={s.isEnabled} onCheckedChange={onToggle} />
      </CardHeader>
      <CardContent>
        <dl className="space-y-2 text-sm">
          <Row label="Interval" value={`Every ${s.cadence.intervalDays} days`} />
          <Row label="Channel order" value={s.cadence.channelOrder.join(' → ')} />
          <Row label="Question set" value={s.cadence.questionSet} />
          <Row label="Staleness threshold" value={`Below ${(s.cadence.stalenessThreshold * 100).toFixed(0)}% confidence`} />
          <Row label="Decay half-life" value={`${s.cadence.decayHalfLifeDays} days`} />
        </dl>
        <div className="bg-muted/50 mt-4 rounded-md p-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium">Projected volume and cost</span>
            <Pill tone={s.isEnabled ? 'warning' : 'muted'}>{s.isEnabled ? 'Live' : 'Preview'}</Pill>
          </div>
          <div className="mt-2 flex items-baseline gap-4">
            <div><p className="text-lg font-semibold tabular-nums">{num(s.projectedMonthlyMessages)}</p><p className="text-muted-foreground text-[11px]">messages / month</p></div>
            <div><p className="text-lg font-semibold tabular-nums">{inr(s.projectedMonthlyCost)}</p><p className="text-muted-foreground text-[11px]">at ₹0.72 / conversation</p></div>
          </div>
        </div>
      </CardContent>
    </Card>
  )
}

function Row({ label, value }: { label: string; value: string }) {
  return <div className="flex items-baseline justify-between gap-3"><dt className="text-muted-foreground text-xs">{label}</dt><dd className="text-sm">{value}</dd></div>
}

export function RepliesToReview() {
  const qc = useQueryClient()
  const { data, isLoading } = useQuery({ queryKey: ['availabilityResponses', { state: 'needs_review' }], queryFn: () => api.availabilityResponses({ state: 'needs_review' }) })
  const [correcting, setCorrecting] = useState<AvailabilityResponse | null>(null)
  const [correction, setCorrection] = useState('')

  const review = useMutation({
    mutationFn: ({ id, d, c }: { id: string; d: 'accept' | 'correct' | 'reject'; c?: string }) => actions.reviewResponse(id, d, c),
    onSuccess: (_r, v) => {
      qc.invalidateQueries({ queryKey: ['availabilityResponses'] })
      qc.invalidateQueries({ queryKey: ['candidates'] })
      setCorrecting(null)
      toast.success(v.d === 'reject' ? 'Rejected — confidence was not reset.' : 'Confirmed. Confidence reset to full, exactly as a structured response would.')
    },
  })

  return (
    <>
      <PageHeader
        title="Replies to review"
        description="Free-text and spoken replies the platform was not confident it understood. A response below the threshold never resets availability confidence on its own — a misparse would drop a candidate out of cadence silently."
      />
      {isLoading ? <p className="text-muted-foreground text-sm">Loading…</p> : (
        <div className="space-y-3">
          {data?.map((r) => (
            <Card key={r.id}>
              <CardContent className="pt-6">
                <div className="mb-3 flex flex-wrap items-center gap-2">
                  <Link to={`/candidates/${r.candidateId}`} className="font-medium hover:underline">{lookup.candidateName(r.candidateId)}</Link>
                  <Pill tone="muted">{titleCase(r.channel)}</Pill>
                  <Pill tone="warning">Confidence {r.confidence?.toFixed(2)} — below 0.80</Pill>
                  <span className="text-muted-foreground ml-auto text-xs">{fmtDateTime(r.receivedAt)}</span>
                </div>
                <div className="grid gap-3 md:grid-cols-2">
                  <div>
                    <p className="text-muted-foreground mb-1 text-xs">What the candidate said</p>
                    <p className="bg-muted rounded-md p-3 text-sm italic">“{r.rawText}”</p>
                  </div>
                  <div>
                    <p className="text-muted-foreground mb-1 text-xs">What the platform read it as</p>
                    <p className="border-primary/30 bg-primary/5 rounded-md border p-3 text-sm">{r.interpreted}</p>
                  </div>
                </div>
                <div className="mt-4 flex flex-wrap gap-2">
                  <Button size="sm" onClick={() => review.mutate({ id: r.id, d: 'accept' })}><Check className="size-3.5" /> Accept the reading</Button>
                  <Button size="sm" variant="outline" onClick={() => { setCorrecting(r); setCorrection(r.interpreted ?? '') }}><Pencil className="size-3.5" /> Correct it</Button>
                  <Button size="sm" variant="ghost" onClick={() => review.mutate({ id: r.id, d: 'reject' })}><X className="size-3.5" /> Reject</Button>
                </div>
              </CardContent>
            </Card>
          ))}
          {!data?.length && <Card><CardContent className="text-muted-foreground pt-6 text-sm">Nothing waiting. Structured template and app responses write back without review.</CardContent></Card>}
        </div>
      )}
      <SpecNote>
        A corrected response resets confidence the same way a structured one does. No accuracy threshold or
        human-review path was specified for parsed responses — this queue is the working assumption held until
        that decision closes.
      </SpecNote>

      <Dialog open={!!correcting} onOpenChange={(v) => !v && setCorrecting(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Correct the reading</DialogTitle>
            <DialogDescription>The corrected value writes back to the candidate record and resets confidence.</DialogDescription>
          </DialogHeader>
          <div className="space-y-3">
            <div className="space-y-1.5">
              <Label>Original message</Label>
              <p className="bg-muted rounded-md p-3 text-sm italic">“{correcting?.rawText}”</p>
            </div>
            <div className="space-y-1.5">
              <Label>Corrected interpretation</Label>
              <Textarea rows={2} value={correction} onChange={(e) => setCorrection(e.target.value)} />
            </div>
            <DemoCredentials tone="tip"
              rows={[{ label: 'Correction', value: 'Available · nights · weekdays only' }]}
              note="Availability is written back to the field the candidate module owns — Base A as a notice period, Base B as time windows within a travel radius."
            />
          </div>
          <DialogFooter>
            <Button variant="ghost" onClick={() => setCorrecting(null)}>Cancel</Button>
            <Button onClick={() => review.mutate({ id: correcting!.id, d: 'correct', c: correction })}>Save correction</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  )
}

export function CallLog() {
  const { data, isLoading, error, refetch } = useQuery({ queryKey: ['voiceCalls'], queryFn: api.voiceCalls })
  const columns: Column<VoiceCall>[] = [
    { key: 'cand', header: 'Candidate', cell: (c) => <Link to={`/candidates/${c.candidateId}`} className="font-medium hover:underline" onClick={(e) => e.stopPropagation()}>{lookup.candidateName(c.candidateId)}</Link> },
    { key: 'when', header: 'Started', cell: (c) => <span className="text-sm">{fmtDateTime(c.startedAt)}</span> },
    { key: 'dur', header: 'Duration', cell: (c) => <span className="tabular-nums">{c.durationSeconds ? `${c.durationSeconds}s` : '—'}</span> },
    { key: 'state', header: 'Outcome', cell: (c) => <StatusBadge status={c.state} /> },
    {
      key: 'conf', header: 'Extraction',
      cell: (c) => c.extractionConfidence !== undefined
        ? <Pill tone={c.extractionConfidence < 0.8 ? 'warning' : 'success'}>{c.extractionConfidence.toFixed(2)}{c.extractionConfidence < 0.8 ? ' — to review' : ''}</Pill>
        : <span className="text-muted-foreground text-xs">—</span>,
    },
    { key: 'cost', header: 'Cost', cell: (c) => <span className="text-muted-foreground tabular-nums">{c.costUnits ? inr(c.costUnits) : '—'}</span> },
    { key: 'play', header: '', cell: (c) => c.transcript ? <Button size="sm" variant="ghost"><Play className="size-3.5" /> Play</Button> : null },
  ]
  const transcripts = data?.filter((c) => c.transcript).slice(0, 2) ?? []
  return (
    <>
      <PageHeader
        title="Call log"
        description="Every automated call with its duration, outcome and cost. The voice provider has not been named — the integration and the answer extraction are what Apollo is buying, not the calling service itself."
      />
      <div className="mb-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard label="Completed" value={data?.filter((c) => c.state === 'completed').length ?? '—'} tone="success" />
        <StatCard label="No answer" value={data?.filter((c) => c.state === 'no_answer').length ?? '—'} hint="Retried per the campaign policy" />
        <StatCard label="Needing review" value={data?.filter((c) => (c.extractionConfidence ?? 1) < 0.8).length ?? '—'} tone="warning" />
        <StatCard label="Cost this period" value={inr(data?.reduce((a, c) => a + c.costUnits, 0) ?? 0)} hint="Per minute, plus AI inference" />
      </div>
      <DataTable rows={data} columns={columns} loading={isLoading} error={error} onRetry={refetch} emptyTitle="No calls yet" emptyBody="Voice campaigns reach candidates who have not answered on any other channel." />
      {transcripts.map((c) => (
        <Card key={c.id} className="mt-4">
          <CardHeader><CardTitle className="text-sm">Transcript · {lookup.candidateName(c.candidateId)}</CardTitle></CardHeader>
          <CardContent>
            <p className="bg-muted rounded-md p-3 text-sm italic">“{c.transcript}”</p>
            <SpecNote>Recordings are stored with residency and retention applied, and a low-confidence extraction routes to review rather than writing back silently.</SpecNote>
          </CardContent>
        </Card>
      ))}
    </>
  )
}

export function CadenceRuns() {
  const { data, isLoading, error, refetch } = useQuery({ queryKey: ['cadenceRuns'], queryFn: api.cadenceRuns })
  const columns: Column<CadenceRun>[] = [
    { key: 'date', header: 'Run date', cell: (r) => <span className="text-sm">{fmtDate(r.runDate)}</span> },
    { key: 'seg', header: 'Segment', cell: (r) => <span className="text-sm">{r.segmentId.replace('seg-', '').replace(/_/g, ' ')}</span> },
    { key: 'sel', header: 'Selected', cell: (r) => <span className="font-medium tabular-nums">{num(r.selectedCount)}</span> },
    { key: 'optout', header: 'Suppressed · opt-out', cell: (r) => <span className="text-muted-foreground tabular-nums">{r.suppressedOptOut}</span> },
    { key: 'freq', header: 'Suppressed · frequency cap', cell: (r) => <span className="text-muted-foreground tabular-nums">{r.suppressedFrequency}</span> },
    {
      key: 'consent', header: 'Suppressed · no consent basis',
      cell: (r) => <Pill tone="warning">{r.suppressedConsent}</Pill>,
    },
    { key: 'cost', header: 'Projected cost', cell: (r) => <span className="tabular-nums">{inr(r.projectedCostUnits)}</span> },
  ]
  return (
    <>
      <PageHeader
        title="Cadence runs"
        description="Which rule selected which candidates on which date, and how many were suppressed and why. Every run is auditable."
      />
      <DataTable rows={data} columns={columns} loading={isLoading} error={error} onRetry={refetch} emptyTitle="No runs yet" emptyBody="Enable a segment to start selecting." />
      <SpecNote>
        The suppressed-consent column is the migrated CPAL base. Those candidates never consented through this
        platform, so they are excluded from every run until Apollo legal confirms the basis — visible here rather
        than contacted on an assumption.
      </SpecNote>
    </>
  )
}

export function DeliveryLog() {
  const [channel, setChannel] = useState('all')
  const [status, setStatus] = useState('all')
  const [cause, setCause] = useState('all')
  const filters = { channel: channel === 'all' ? undefined : channel, status: status === 'all' ? undefined : status, cause: cause === 'all' ? undefined : cause }
  const { data, isLoading, error, refetch } = useQuery({ queryKey: ['messages', filters], queryFn: () => api.messages(filters) })

  const columns: Column<Message>[] = [
    { key: 'to', header: 'Recipient', cell: (m) => (<div className="min-w-[150px]"><p className="text-sm font-medium">{m.recipientName}</p><p className="text-muted-foreground font-mono text-xs">{m.recipientAddress}</p></div>) },
    { key: 'ch', header: 'Channel', cell: (m) => <Pill tone="muted">{titleCase(m.channel)}</Pill> },
    { key: 'cause', header: 'Caused by', cell: (m) => <code className="bg-muted rounded px-1.5 py-0.5 text-xs">{m.cause}</code> },
    { key: 'body', header: 'Message', cell: (m) => <span className="text-muted-foreground line-clamp-1 max-w-xs text-xs">{m.body}</span> },
    { key: 'when', header: 'Queued', cell: (m) => <span className="text-sm">{fmtDateTime(m.queuedAt)}</span> },
    { key: 'cost', header: 'Cost', cell: (m) => <span className="text-muted-foreground tabular-nums">{m.costUnits ? inr(m.costUnits) : '—'}</span> },
    { key: 'status', header: 'Status', cell: (m) => <div className="flex flex-col gap-1"><StatusBadge status={m.status} />{m.error && <span className="text-destructive text-[11px]">{m.error}</span>}</div> },
  ]

  const whatsapp = data?.filter((m) => m.channel === 'whatsapp') ?? []
  const followup = whatsapp.filter((m) => m.cause === 'demand.followup')
  const cadence = whatsapp.filter((m) => m.cause === 'engagement.cadence')

  return (
    <>
      <PageHeader
        title="Delivery log"
        description="Every message sent, whether it arrived, and what it cost. Cost is attributed to its cause, which is how follow-up spend is separated from cadence spend on the shared WhatsApp number."
      />
      <div className="mb-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard label="Sent" value={data?.length ?? '—'} icon={MessageSquare} />
        <StatCard label="Failed or given up" value={data?.filter((m) => ['failed', 'given_up'].includes(m.status)).length ?? '—'} tone="danger" hint="Given-up messages are re-queueable by an operator" />
        <StatCard label="A1 follow-up cost" value={inr(followup.reduce((a, m) => a + m.costUnits, 0))} hint="Chasing missing requisition fields" />
        <StatCard label="D10 cadence cost" value={inr(cadence.reduce((a, m) => a + m.costUnits, 0))} hint="Availability contact — same number, different cause" />
      </div>
      <FilterBar>
        <Select value={channel} onValueChange={setChannel}>
          <SelectTrigger size="sm" className="w-[150px]"><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Any channel</SelectItem>
            {['whatsapp', 'sms', 'email', 'push'].map((c) => <SelectItem key={c} value={c}>{titleCase(c)}</SelectItem>)}
          </SelectContent>
        </Select>
        <Select value={status} onValueChange={setStatus}>
          <SelectTrigger size="sm" className="w-[150px]"><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Any status</SelectItem>
            {['queued', 'sent', 'delivered', 'read', 'failed', 'given_up'].map((c) => <SelectItem key={c} value={c}>{titleCase(c)}</SelectItem>)}
          </SelectContent>
        </Select>
        <Select value={cause} onValueChange={setCause}>
          <SelectTrigger size="sm" className="w-[200px]"><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Any cause</SelectItem>
            {['demand.followup', 'engagement.cadence', 'selection.offer', 'placement.checkin', 'auth.otp', 'billing.dunning'].map((c) => <SelectItem key={c} value={c}>{c}</SelectItem>)}
          </SelectContent>
        </Select>
      </FilterBar>
      <DataTable rows={data?.slice(0, 40)} columns={columns} loading={isLoading} error={error} onRetry={refetch} emptyTitle="No messages match" emptyBody="Clear the cause filter to see everything sent." dense />
      <SpecNote>
        One registered WhatsApp number is shared across follow-up and cadence — one registration, not two — which
        is exactly why every message carries its cause. Delivery receipts arriving later correct an optimistic
        “sent” status.
      </SpecNote>
    </>
  )
}

void Progress
void ConfidenceMeter
