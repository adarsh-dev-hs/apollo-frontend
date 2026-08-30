import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { Link } from 'react-router-dom'
import { api, actions, lookup } from '@/mocks/api'
import { PageHeader, StatCard, SpecNote, KeyValue } from '@/components/common/page'
import { DataTable, FilterBar, type Column } from '@/components/common/data-table'
import { StatusBadge, Pill, FlagChip } from '@/components/common/indicators'
import { ReasonDialog } from '@/components/common/reason-dialog'
import { DemoCredentials } from '@/components/common/DemoCredentials'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { toast } from 'sonner'
import { fmtDate, fmtDateTime, inr, titleCase, REJECTION_REASONS } from '@/lib/format'
import type { Interview, Offer, Shortlist } from '@/types'
import { CalendarClock, RotateCcw, XCircle, Star, Send, FileSignature, Eye } from 'lucide-react'

export function Interviews() {
  const qc = useQueryClient()
  const [state, setState] = useState('all')
  const [recruiterId, setRecruiterId] = useState('all')
  const [cancelling, setCancelling] = useState<string | null>(null)
  const [feedbackOf, setFeedbackOf] = useState<Interview | null>(null)
  const filters = { state: state === 'all' ? undefined : state, recruiterId: recruiterId === 'all' ? undefined : recruiterId }
  const { data, isLoading, error, refetch } = useQuery({ queryKey: ['interviews', filters], queryFn: () => api.interviews(filters) })
  const { data: users } = useQuery({ queryKey: ['users'], queryFn: api.users })

  const cancel = useMutation({
    mutationFn: (reason: string) => actions.cancelInterview(cancelling!, reason),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['interviews'] }); toast.success('Interview cancelled. The candidate returns to the shortlist and the requisition aging clock is unaffected.') },
  })

  const awaitingFeedback = data?.filter((i) => i.state === 'held').length ?? 0

  const columns: Column<Interview>[] = [
    {
      key: 'cand', header: 'Candidate',
      cell: (i) => (
        <div className="min-w-[160px]">
          <Link to={`/candidates/${i.candidateId}`} className="font-medium hover:underline" onClick={(e) => e.stopPropagation()}>{lookup.candidateName(i.candidateId)}</Link>
          <p className="text-muted-foreground text-xs">{lookup.requisition(i.requisitionId)?.roleTitle}</p>
        </div>
      ),
    },
    { key: 'client', header: 'Client', cell: (i) => <span className="text-sm">{lookup.clientName(lookup.requisition(i.requisitionId)?.clientId)}</span> },
    { key: 'when', header: 'Scheduled', cell: (i) => <span className="text-sm">{i.scheduledStart ? fmtDateTime(i.scheduledStart) : <span className="text-muted-foreground">Awaiting both confirmations</span>}</span> },
    { key: 'fmt', header: 'Format', cell: (i) => <Pill tone="muted">{titleCase(i.format)}</Pill> },
    { key: 'recruiter', header: 'Recruiter', cell: (i) => <span className="text-sm">{lookup.userName(i.recruiterId)}</span> },
    {
      key: 'resched', header: 'Reschedules',
      cell: (i) => i.rescheduleCount > 1 ? <FlagChip>{i.rescheduleCount}× — fulfilment risk</FlagChip> : <span className="text-muted-foreground text-sm tabular-nums">{i.rescheduleCount}</span>,
    },
    { key: 'state', header: 'State', cell: (i) => <div className="flex items-center gap-2"><StatusBadge status={i.state} />{i.state === 'held' && <Pill tone="warning">Awaiting feedback</Pill>}</div> },
    {
      key: 'act', header: '',
      cell: (i) => (
        <div className="flex gap-1.5">
          {i.state === 'held' && <Button size="sm" variant="outline" onClick={(e) => { e.stopPropagation(); setFeedbackOf(i) }}><Star className="size-3.5" /> Feedback</Button>}
          {['proposed', 'confirmed'].includes(i.state) && (
            <>
              <Button size="sm" variant="ghost" onClick={(e) => e.stopPropagation()}><RotateCcw className="size-3.5" /></Button>
              <Button size="sm" variant="ghost" onClick={(e) => { e.stopPropagation(); setCancelling(i.id) }}><XCircle className="size-3.5" /></Button>
            </>
          )}
        </div>
      ),
    },
  ]

  return (
    <>
      <PageHeader
        title="Interviews"
        description="Slots are proposed to both sides — the candidate confirms in the app or on WhatsApp, the client through a tokenised link with no login. Both confirmations are required before an interview is confirmed."
        actions={<Button size="sm"><CalendarClock className="size-3.5" /> Propose an interview</Button>}
      />
      <div className="mb-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard label="Scheduled" value={data?.filter((i) => i.state === 'confirmed').length ?? '—'} />
        <StatCard label="Awaiting feedback" value={awaitingFeedback} tone={awaitingFeedback ? 'warning' : 'default'} hint="Visible so the pipeline does not stall silently" />
        <StatCard label="Awaiting confirmation" value={data?.filter((i) => i.state === 'proposed').length ?? '—'} hint="Expired proposals return to the recruiter" />
        <StatCard label="Cancelled" value={data?.filter((i) => i.state === 'cancelled').length ?? '—'} />
      </div>
      <FilterBar>
        <Select value={state} onValueChange={setState}>
          <SelectTrigger size="sm" className="w-[180px]"><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Any state</SelectItem>
            {['proposed', 'confirmed', 'held', 'feedback_recorded', 'cancelled'].map((s) => <SelectItem key={s} value={s}>{s.replace(/_/g, ' ')}</SelectItem>)}
          </SelectContent>
        </Select>
        <Select value={recruiterId} onValueChange={setRecruiterId}>
          <SelectTrigger size="sm" className="w-[190px]"><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Any recruiter</SelectItem>
            {users?.filter((u) => u.roles.includes('recruiter')).map((u) => <SelectItem key={u.id} value={u.id}>{u.fullName}</SelectItem>)}
          </SelectContent>
        </Select>
      </FilterBar>
      <DataTable rows={data} columns={columns} loading={isLoading} error={error} onRetry={refetch} emptyTitle="No interviews match" emptyBody="Filtering by recruiter supports the daily morning call workflow." />
      <SpecNote>
        Rescheduling preserves the original slot in history rather than overwriting it, and repeated rescheduling
        is visible as a pattern because it is a fulfilment risk signal. Cancellation does not stop the requisition
        aging clock — only hold does.
      </SpecNote>

      <ReasonDialog
        open={!!cancelling} onOpenChange={(v) => !v && setCancelling(null)}
        title="Cancel this interview" destructive
        description="The candidate returns to the shortlist rather than being removed. Both parties are notified on their existing channels."
        reasons={['Client rescheduled the panel', 'Candidate withdrew', 'Panel unavailable', 'Requisition put on hold']}
        confirmLabel="Cancel interview"
        onConfirm={async (reason) => { await cancel.mutateAsync(reason) }}
      />
      <FeedbackDialog interview={feedbackOf} onClose={() => setFeedbackOf(null)} />
    </>
  )
}

function FeedbackDialog({ interview, onClose }: { interview: Interview | null; onClose: () => void }) {
  const qc = useQueryClient()
  const [ratings, setRatings] = useState<Record<string, number>>({ 'Clinical knowledge': 4, Communication: 3, 'Unit fit': 4 })
  const [comments, setComments] = useState('')
  const m = useMutation({
    mutationFn: () => actions.submitFeedback(interview!.id, ratings, comments),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['interviews'] }); onClose(); toast.success('Feedback recorded in a structured form, so it can feed the ranking write-back.') },
  })
  return (
    <Dialog open={!!interview} onOpenChange={(v) => !v && onClose()}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Interview feedback</DialogTitle>
          <DialogDescription>Captured in fixed fields, not only free text — free text cannot feed back into ranking.</DialogDescription>
        </DialogHeader>
        <div className="space-y-4">
          {Object.keys(ratings).map((k) => (
            <div key={k} className="flex items-center justify-between gap-3">
              <Label className="flex-1">{k}</Label>
              <div className="flex gap-1">
                {[1, 2, 3, 4, 5].map((n) => (
                  <button key={n} onClick={() => setRatings((r) => ({ ...r, [k]: n }))} className="p-0.5">
                    <Star className={n <= ratings[k] ? 'size-5 fill-[var(--warning)] text-[var(--warning)]' : 'text-muted-foreground size-5'} />
                  </button>
                ))}
              </div>
            </div>
          ))}
          <div className="space-y-1.5">
            <Label>Comments</Label>
            <Textarea rows={3} value={comments} onChange={(e) => setComments(e.target.value)} placeholder="What the ratings do not capture" />
          </div>
          <DemoCredentials
            rows={[{ label: 'Ratings', value: '4 / 3 / 4', hint: 'click the stars' }, { label: 'Comments', value: 'Strong on ventilator management. Hesitant on escalation protocol.' }]}
            note="Rating dimensions differ by candidate category where the taxonomy defines it. Client-side feedback arrives through a tokenised link — there is no client login."
          />
        </div>
        <DialogFooter>
          <Button variant="ghost" onClick={onClose}>Cancel</Button>
          <Button onClick={() => m.mutate()} disabled={m.isPending}>Record feedback</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

export function Offers() {
  const qc = useQueryClient()
  const [state, setState] = useState('all')
  const { data, isLoading, error, refetch } = useQuery({ queryKey: ['offers', { state }], queryFn: () => api.offers(state === 'all' ? {} : { state }) })
  const send = useMutation({ mutationFn: (id: string) => actions.sendOffer(id), onSuccess: () => { qc.invalidateQueries({ queryKey: ['offers'] }); toast.success('Offer sent over WhatsApp, with email as the alternative.') } })

  const columns: Column<Offer>[] = [
    { key: 'ref', header: 'Offer', cell: (o) => (<div><p className="font-mono text-xs">{o.reference}</p><p className="text-muted-foreground text-xs">{o.templateName}</p></div>) },
    { key: 'cand', header: 'Candidate', cell: (o) => <Link to={`/candidates/${o.candidateId}`} className="font-medium hover:underline" onClick={(e) => e.stopPropagation()}>{lookup.candidateName(o.candidateId)}</Link> },
    { key: 'client', header: 'Client', cell: (o) => lookup.clientName(lookup.requisition(o.requisitionId)?.clientId) },
    { key: 'ctc', header: 'CTC', cell: (o) => <span className="tabular-nums">{inr(o.ctc)}</span> },
    { key: 'fee', header: 'Placement fee', cell: (o) => <span className="text-sm tabular-nums">{o.placementFeePct}% · {inr(Math.round((o.ctc * o.placementFeePct) / 100))}</span> },
    {
      key: 'track', header: 'Tracking',
      cell: (o) => (
        <div className="flex items-center gap-2 text-xs">
          <Pill tone={o.sentAt ? 'success' : 'muted'}>Sent</Pill>
          <Pill tone={o.openedAt ? 'success' : 'muted'}>Opened</Pill>
          <Pill tone={o.signedAt ? 'success' : 'muted'}>Signed</Pill>
        </div>
      ),
    },
    {
      key: 'exp', header: 'Expires',
      cell: (o) => {
        const days = Math.round((new Date(o.expiresAt).getTime() - Date.now()) / 86400000)
        return o.state === 'signed' ? <span className="text-muted-foreground text-sm">—</span>
          : days < 0 ? <FlagChip>Expired</FlagChip>
          : <span className={days <= 2 ? 'text-[var(--warning)] text-sm font-medium' : 'text-sm'}>{days}d left</span>
      },
    },
    { key: 'state', header: 'State', cell: (o) => <StatusBadge status={o.state} /> },
    {
      key: 'act', header: '',
      cell: (o) => o.state === 'generated'
        ? <Button size="sm" onClick={(e) => { e.stopPropagation(); send.mutate(o.id) }}><Send className="size-3.5" /> Send</Button>
        : o.state === 'expired'
          ? <Button size="sm" variant="outline" onClick={(e) => e.stopPropagation()}>Reissue</Button>
          : null,
    },
  ]

  return (
    <>
      <PageHeader
        title="Offers"
        description="Generated from a template selected by state, role and skill. Without an accepted offer there is no joining event — and no placement, no trial, no day-90 record and no invoice."
        actions={<Button size="sm"><FileSignature className="size-3.5" /> Create offer</Button>}
      />
      <div className="mb-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard label="Sent, not opened" value={data?.filter((o) => o.sentAt && !o.openedAt).length ?? '—'} hint="Distinguishable from undelivered" />
        <StatCard label="Opened, not signed" value={data?.filter((o) => o.openedAt && !o.signedAt).length ?? '—'} tone="warning" />
        <StatCard label="Signed" value={data?.filter((o) => o.state === 'signed').length ?? '—'} tone="success" hint="Each maps to the contract version in force at signature" />
        <StatCard label="Declined or expired" value={data?.filter((o) => ['declined', 'expired'].includes(o.state)).length ?? '—'} />
      </div>
      <FilterBar>
        <Select value={state} onValueChange={setState}>
          <SelectTrigger size="sm" className="w-[170px]"><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Any state</SelectItem>
            {['generated', 'sent', 'opened', 'signed', 'expired', 'declined'].map((s) => <SelectItem key={s} value={s}>{s}</SelectItem>)}
          </SelectContent>
        </Select>
      </FilterBar>
      <DataTable rows={data} columns={columns} loading={isLoading} error={error} onRetry={refetch} emptyTitle="No offers match" emptyBody="Accept a candidate on a requisition to generate one." />
      <SpecNote>
        A viewed-but-unsigned offer is distinguishable from an undelivered one. An expired offer is reissued as a
        new version rather than reopened, and the placement fee is fixed on the offer so billing reads a settled
        figure at day 90.
      </SpecNote>
    </>
  )
}

export function Shortlists() {
  const { data, isLoading, error, refetch } = useQuery({ queryKey: ['shortlists'], queryFn: api.shortlists })
  const columns: Column<Shortlist>[] = [
    { key: 'req', header: 'Requisition', cell: (s) => (<div><Link to={`/requisitions/${s.requisitionId}`} className="font-mono text-xs text-primary hover:underline">{lookup.requisition(s.requisitionId)?.reference}</Link><p className="text-sm">{lookup.requisition(s.requisitionId)?.roleTitle}</p></div>) },
    { key: 'client', header: 'Client', cell: (s) => lookup.clientName(lookup.requisition(s.requisitionId)?.clientId) },
    { key: 'n', header: 'Candidates', cell: (s) => <span className="tabular-nums">{s.entries.length}</span> },
    {
      key: 'resp', header: 'Client response',
      cell: (s) => {
        const answered = s.entries.filter((e) => e.clientResponse).length
        return answered ? <span className="text-sm">{answered} of {s.entries.length} answered</span> : <span className="text-muted-foreground text-sm">—</span>
      },
    },
    { key: 'sub', header: 'Submitted', cell: (s) => <span className="text-sm">{s.submittedAt ? `${fmtDate(s.submittedAt)} · ${s.submittedBy}` : '—'}</span> },
    { key: 'state', header: 'State', cell: (s) => <StatusBadge status={s.state} /> },
  ]
  return (
    <>
      <PageHeader title="Shortlists" description="Submission is an explicit recruiter act — nothing is auto-submitted to a client. Each submission issues one tokenised link to an identified recipient." />
      <DataTable rows={data} columns={columns} loading={isLoading} error={error} onRetry={refetch} rowHref={(s) => `/requisitions/${s.requisitionId}`} emptyTitle="No shortlists yet" emptyBody="Build one from a ranked set on any requisition." />
    </>
  )
}

export function SelectionDecisionPanel({ requisitionId, candidateId }: { requisitionId: string; candidateId: string }) {
  const qc = useQueryClient()
  const [open, setOpen] = useState(false)
  const record = useMutation({
    mutationFn: ({ d, reason }: { d: 'accepted' | 'held' | 'rejected'; reason?: string }) => actions.recordDecision(requisitionId, candidateId, d, reason),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['audit', 'requisition', requisitionId] }); toast.success('Decision recorded. The reason writes back into ranking asynchronously, without gating the offer stage.') },
    onError: (e) => toast.error((e as Error).message),
  })
  return (
    <Card>
      <CardHeader><CardTitle className="text-sm">Decision</CardTitle></CardHeader>
      <CardContent>
        <KeyValue items={[{ label: 'Candidate', value: lookup.candidateName(candidateId) }, { label: 'Requisition', value: lookup.requisition(requisitionId)?.reference }]} />
        <div className="mt-4 flex flex-wrap gap-2">
          <Button size="sm" onClick={() => record.mutate({ d: 'accepted' })}>Accept — move to offer</Button>
          <Button size="sm" variant="outline" onClick={() => record.mutate({ d: 'held' })}>Hold on the shortlist</Button>
          <Button size="sm" variant="destructive" onClick={() => setOpen(true)}>Reject</Button>
        </div>
        <SpecNote>A rejection requires a structured reason from the configured taxonomy — free text alone is rejected, because the reason has to be countable in the stage-loss report.</SpecNote>
        <ReasonDialog
          open={open} onOpenChange={setOpen} destructive
          title="Reject this candidate"
          description="The reason is stored as a code and feeds the ranking write-back."
          reasons={REJECTION_REASONS} confirmLabel="Record rejection"
          onConfirm={async (reason) => { await record.mutateAsync({ d: 'rejected', reason }) }}
        />
      </CardContent>
    </Card>
  )
}

void Eye
