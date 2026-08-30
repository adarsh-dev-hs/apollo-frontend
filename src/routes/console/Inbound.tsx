import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { api, actions, lookup, db } from '@/mocks/api'
import { PageHeader, SpecNote, Section } from '@/components/common/page'
import { DataTable, FilterBar, type Column } from '@/components/common/data-table'
import { StatusBadge, Pill } from '@/components/common/indicators'
import { DemoCredentials } from '@/components/common/DemoCredentials'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetDescription } from '@/components/ui/sheet'
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from '@/components/ui/dialog'
import { Label } from '@/components/ui/label'
import { Progress } from '@/components/ui/progress'
import { toast } from 'sonner'
import { CHANNEL_LABEL, fmtDateTime, relative } from '@/lib/format'
import type { InboundRecord } from '@/types'
import { Play, Link2, ArrowRightLeft, FileText, Mic, Send, AlertTriangle } from 'lucide-react'
import { Link } from 'react-router-dom'

export default function Inbound() {
  const [channel, setChannel] = useState('all')
  const [state, setState] = useState('all')
  const [open, setOpen] = useState<InboundRecord | null>(null)
  const filters = { channel: channel === 'all' ? undefined : channel, state: state === 'all' ? undefined : state }
  const { data, isLoading, error, refetch } = useQuery({ queryKey: ['inbound', filters], queryFn: () => api.inbound(filters) })

  const columns: Column<InboundRecord>[] = [
    { key: 'ch', header: 'Channel', cell: (r) => <div className="flex items-center gap-1.5">{r.hasAudio && <Mic className="size-3.5 text-primary" />}<span className="text-sm">{CHANNEL_LABEL[r.channel]}</span></div> },
    { key: 'sender', header: 'Sender', cell: (r) => (<div><p className="text-sm">{r.senderName}</p><p className="text-muted-foreground font-mono text-xs">{r.senderRaw}</p></div>) },
    { key: 'time', header: 'Received', cell: (r) => <div><p className="text-sm">{relative(r.receivedAt)}</p><p className="text-muted-foreground text-xs">{fmtDateTime(r.receivedAt)}</p></div> },
    { key: 'intent', header: 'Intent', cell: (r) => r.intentSet ? <div className="flex items-center gap-1.5"><Pill tone={r.intentSet === 'demand' ? 'info' : 'neutral'}>{r.intentSet.replace('_', ' ')}</Pill><span className="text-muted-foreground text-xs tabular-nums">{r.intentConfidence?.toFixed(2)}</span></div> : <span className="text-muted-foreground text-xs">—</span> },
    { key: 'state', header: 'State', cell: (r) => <StatusBadge status={r.state} /> },
    { key: 'consumed', header: 'Became', cell: (r) => r.requisitionId ? <Link to={`/requisitions/${r.requisitionId}`} className="text-primary text-xs hover:underline" onClick={(e) => e.stopPropagation()}>{lookup.requisition(r.requisitionId)?.reference}</Link> : <span className="text-muted-foreground text-xs">—</span> },
  ]

  return (
    <>
      <PageHeader
        title="Inbound"
        description="Every message and file received across all live channels, in whatever state it reached. The record stays retrievable after a requisition is created from it."
      />
      <FilterBar>
        <Select value={channel} onValueChange={setChannel}>
          <SelectTrigger size="sm" className="w-[180px]"><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Any channel</SelectItem>
            {Object.entries(CHANNEL_LABEL).map(([k, v]) => <SelectItem key={k} value={k}>{v}</SelectItem>)}
          </SelectContent>
        </Select>
        <Select value={state} onValueChange={setState}>
          <SelectTrigger size="sm" className="w-[170px]"><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Any state</SelectItem>
            {['received', 'identified', 'unmatched', 'parsed', 'unparseable', 'consumed'].map((s) => <SelectItem key={s} value={s}>{s}</SelectItem>)}
          </SelectContent>
        </Select>
        <div className="ml-auto flex gap-2">
          <Button variant="outline" size="sm" asChild><Link to="/inbound/unmatched">Unmatched senders</Link></Button>
          <Button variant="outline" size="sm" asChild><Link to="/inbound/manual-entry">Manual entry queue</Link></Button>
        </div>
      </FilterBar>
      <DataTable
        rows={data} columns={columns} loading={isLoading} error={error} onRetry={refetch}
        emptyTitle="No inbound records match the filter"
        emptyBody="Clear the channel filter to see everything that has arrived."
      />
      <SpecNote>
        The receiver, queue, sender resolution, intent classification and retry are built once and shared.
        Candidate replies register against the same stack rather than getting a pipeline of their own.
      </SpecNote>
      <InboundSheet record={open} onClose={() => setOpen(null)} />
    </>
  )
}

export function InboundSheet({ record, onClose }: { record: InboundRecord | null; onClose: () => void }) {
  const qc = useQueryClient()
  const reclassify = useMutation({
    mutationFn: (intent: 'demand' | 'candidate_response') => actions.reclassify(record!.id, intent),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['inbound'] }); toast.success('Reclassified without re-ingestion.') },
  })
  return (
    <Sheet open={!!record} onOpenChange={(v) => !v && onClose()}>
      <SheetContent className="w-full overflow-y-auto sm:max-w-lg">
        {record && (
          <>
            <SheetHeader>
              <SheetTitle>{CHANNEL_LABEL[record.channel]}</SheetTitle>
              <SheetDescription>{record.senderRaw} · {fmtDateTime(record.receivedAt)}</SheetDescription>
            </SheetHeader>
            <div className="space-y-4 px-4 pb-6">
              <pre className="bg-muted max-h-80 overflow-auto rounded-md p-3.5 font-mono text-xs whitespace-pre-wrap">{record.rawPayload}</pre>
              {record.transcript && (
                <div>
                  <p className="text-muted-foreground mb-1 text-xs">Transcript · language coverage proven against field audio, not studio samples</p>
                  <p className="bg-muted rounded-md p-3 text-sm italic">“{record.transcript}”</p>
                </div>
              )}
              <div className="flex items-center gap-2">
                <span className="text-muted-foreground text-xs">Classified as</span>
                <Pill tone="info">{record.intentSet ?? 'unclassified'}</Pill>
                <span className="text-muted-foreground text-xs">confidence {record.intentConfidence?.toFixed(2)}</span>
              </div>
              <Button variant="outline" size="sm" onClick={() => reclassify.mutate(record.intentSet === 'demand' ? 'candidate_response' : 'demand')}>
                <ArrowRightLeft className="size-3.5" /> Reclassify to {record.intentSet === 'demand' ? 'candidate response' : 'demand'}
              </Button>
              <SpecNote>The confidence score is shown so recurring misclassification is measurable, and reclassification never re-ingests the message.</SpecNote>
            </div>
          </>
        )}
      </SheetContent>
    </Sheet>
  )
}

export function InboundUnmatched() {
  const qc = useQueryClient()
  const { data, isLoading } = useQuery({ queryKey: ['inbound', { state: 'unmatched' }], queryFn: () => api.inbound({ state: 'unmatched' }) })
  const [linking, setLinking] = useState<InboundRecord | null>(null)
  const [clientId, setClientId] = useState('')
  const link = useMutation({
    mutationFn: () => actions.linkSender(linking!.id, clientId),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['inbound'] }); qc.invalidateQueries({ queryKey: ['summary'] }); setLinking(null); setClientId(''); toast.success('Sender linked. The next message from this address resolves automatically.') },
  })
  const escalate = useMutation({ mutationFn: (id: string) => actions.escalateToBd(id), onSuccess: () => toast.success('Escalated to business development. The record stays unmatched with its payload intact.') })

  return (
    <>
      <PageHeader
        title="Unmatched senders"
        description="Messages whose sender resolves to zero clients or to more than one. Nothing is ever discarded — the payload is preserved on every path, including escalation."
      />
      {isLoading ? <Card><CardContent className="pt-6">Loading…</CardContent></Card> : (
        <div className="space-y-3">
          {data?.map((r) => (
            <Card key={r.id}>
              <CardContent className="pt-6">
                <div className="flex flex-wrap items-start justify-between gap-4">
                  <div className="min-w-[220px] flex-1">
                    <div className="mb-1 flex items-center gap-2">
                      <Pill tone="danger">Unmatched</Pill>
                      <span className="text-muted-foreground text-xs">{CHANNEL_LABEL[r.channel]} · {relative(r.receivedAt)}</span>
                    </div>
                    <p className="font-mono text-sm">{r.senderRaw}</p>
                    <pre className="bg-muted mt-3 max-h-40 overflow-auto rounded-md p-3 font-mono text-xs whitespace-pre-wrap">{r.rawPayload}</pre>
                  </div>
                  <div className="flex shrink-0 flex-col gap-2">
                    <Button size="sm" onClick={() => setLinking(r)}><Link2 className="size-3.5" /> Link to a client</Button>
                    <Button variant="outline" size="sm" onClick={() => escalate.mutate(r.id)}><Send className="size-3.5" /> Escalate to BD</Button>
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
          {!data?.length && <Card><CardContent className="text-muted-foreground pt-6 text-sm">Nothing unmatched. Every inbound message resolved to exactly one client.</CardContent></Card>}
        </div>
      )}
      <SpecNote>A sender matching more than one client routes here for manual selection and is never auto-picked. No requisition can be created from an unmatched record until a client is linked.</SpecNote>

      <Dialog open={!!linking} onOpenChange={(v) => !v && setLinking(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Link this sender to a client</DialogTitle>
            <DialogDescription>The record re-enters parsing, and the sender list is updated so the next send resolves on its own.</DialogDescription>
          </DialogHeader>
          <div className="space-y-3">
            <div className="space-y-1.5">
              <Label>Client</Label>
              <Select value={clientId} onValueChange={setClientId}>
                <SelectTrigger className="w-full"><SelectValue placeholder="Pick the client this sender belongs to" /></SelectTrigger>
                <SelectContent>{db.clients.map((c) => <SelectItem key={c.id} value={c.id}>{c.tradingName}</SelectItem>)}</SelectContent>
              </Select>
            </div>
            <DemoCredentials
              rows={[{ label: 'Client', value: 'Apollo Chennai', hint: 'or any client in the list' }]}
              note="An email address, WhatsApp number or HRMS tenant maps to exactly one client. An identity already claimed by another client is blocked at entry rather than producing a multi-match at ingestion."
            />
          </div>
          <DialogFooter>
            <Button variant="ghost" onClick={() => setLinking(null)}>Cancel</Button>
            <Button onClick={() => link.mutate()} disabled={!clientId || link.isPending}>Link sender</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  )
}

export function InboundManualEntry() {
  const qc = useQueryClient()
  const { data, isLoading } = useQuery({ queryKey: ['inbound', { state: 'unparseable' }], queryFn: () => api.inbound({ state: 'unparseable' }) })
  const convert = useMutation({
    mutationFn: (id: string) => actions.convertToRequisition(id),
    onSuccess: (r) => { qc.invalidateQueries({ queryKey: ['inbound'] }); qc.invalidateQueries({ queryKey: ['board'] }); toast.success(`Created ${r.reference}`, { description: 'Sender, channel and receipt timestamp carried over — never re-keyed.' }) },
  })

  return (
    <>
      <PageHeader
        title="Manual entry queue"
        description="Everything the parser could not read: below-threshold classifications, failed parses and transcription failures. A parse failure never loses a requirement."
      />
      {isLoading ? <Card><CardContent className="pt-6">Loading…</CardContent></Card> : (
        <div className="space-y-3">
          {data?.map((r) => (
            <Card key={r.id}>
              <CardContent className="pt-6">
                <div className="mb-3 flex flex-wrap items-center gap-2">
                  <Pill tone="warning">Unparseable</Pill>
                  <span className="text-muted-foreground text-xs">{CHANNEL_LABEL[r.channel]} · {r.senderName} · {relative(r.receivedAt)}</span>
                  {r.intentConfidence !== undefined && r.intentConfidence < 0.8 && (
                    <Pill tone="warning">Confidence {r.intentConfidence.toFixed(2)} — below the 0.80 threshold</Pill>
                  )}
                </div>
                {r.hasAudio ? (
                  <div className="bg-muted flex items-center gap-3 rounded-md p-3">
                    <Button size="icon" variant="secondary" className="size-9 shrink-0"><Play className="size-4" /></Button>
                    <div className="flex-1">
                      <Progress value={0} className="h-1.5" />
                      <p className="text-muted-foreground mt-1.5 text-xs">Voice note 0:42 · audio retained and playable even though transcription failed</p>
                    </div>
                  </div>
                ) : (
                  <pre className="bg-muted max-h-40 overflow-auto rounded-md p-3 font-mono text-xs whitespace-pre-wrap">{r.rawPayload}</pre>
                )}
                {r.transcript && <p className="text-muted-foreground mt-2 text-sm italic">Partial transcript: “{r.transcript}”</p>}
                <div className="mt-4 flex flex-wrap gap-2">
                  <Button size="sm" onClick={() => convert.mutate(r.id)} disabled={convert.isPending}>
                    <FileText className="size-3.5" /> Open a prefilled requisition
                  </Button>
                  <Button variant="outline" size="sm">Discard with a reason</Button>
                </div>
              </CardContent>
            </Card>
          ))}
          {!data?.length && <Card><CardContent className="text-muted-foreground pt-6 text-sm">The queue is empty. Everything that arrived was read successfully.</CardContent></Card>}
        </div>
      )}
      <SpecNote>
        The form opens already filled with the sender, channel and receipt timestamp. Converting never re-keys
        those three, which is what makes the manual path as traceable as the parsed one.
      </SpecNote>
    </>
  )
}

export function Duplicates() {
  const qc = useQueryClient()
  const { data, isLoading } = useQuery({ queryKey: ['duplicates'], queryFn: api.duplicates })
  const resolve = useMutation({
    mutationFn: ({ id, d }: { id: string; d: 'merged' | 'distinct' }) => actions.resolveDuplicate(id, d),
    onSuccess: (_r, v) => { qc.invalidateQueries({ queryKey: ['duplicates'] }); toast.success(v.d === 'merged' ? 'Merged onto the first requisition.' : 'Kept as two different requirements.') },
  })

  return (
    <>
      <PageHeader
        title="Suspected duplicates"
        description="The same requirement arriving on two channels. A person decides — nothing merges automatically while the dedupe rule is unsettled."
      />
      {isLoading ? <Card><CardContent className="pt-6">Loading…</CardContent></Card> : (
        <div className="space-y-4">
          {data?.map((p) => {
            const a = lookup.requisition(p.aId)
            const b = lookup.requisition(p.bId)
            if (!a || !b) return null
            return (
              <Card key={p.id}>
                <CardContent className="pt-6">
                  <div className="mb-4 flex flex-wrap items-center gap-2">
                    <AlertTriangle className="size-4 text-[var(--warning)]" />
                    <span className="text-sm font-medium">Match score {(p.score * 100).toFixed(0)}%</span>
                    {p.state !== 'suspected' && <StatusBadge status={p.state} />}
                  </div>
                  <div className="grid gap-4 md:grid-cols-2">
                    {[a, b].map((r, i) => (
                      <div key={r.id} className="rounded-md border p-3.5">
                        <p className="text-muted-foreground mb-2 text-xs">{i === 0 ? 'First received' : 'Second received'}</p>
                        <Link to={`/requisitions/${r.id}`} className="font-mono text-xs text-primary hover:underline">{r.reference}</Link>
                        <dl className="mt-3 space-y-1.5 text-sm">
                          <Row label="Client" value={lookup.clientName(r.clientId)} same={p.matchKeys.client} />
                          <Row label="Role" value={r.roleTitle} same={p.matchKeys.role} />
                          <Row label="Positions" value={String(r.positionsRequested)} same={p.matchKeys.positions} />
                          <Row label="Channel" value={CHANNEL_LABEL[r.sourceChannel]} same={false} />
                        </dl>
                      </div>
                    ))}
                  </div>
                  {p.state === 'suspected' && (
                    <div className="mt-4 flex flex-wrap gap-2">
                      <Button size="sm" onClick={() => resolve.mutate({ id: p.id, d: 'merged' })}>Same requirement — merge</Button>
                      <Button variant="outline" size="sm" onClick={() => resolve.mutate({ id: p.id, d: 'distinct' })}>Different — keep both</Button>
                    </div>
                  )}
                </CardContent>
              </Card>
            )
          })}
        </div>
      )}
      <SpecNote>
        Match keys are configurable, so the confirmed rule drops in without a rebuild. Until then, no automatic
        merge occurs anywhere — a negative test enforces it.
      </SpecNote>
    </>
  )
}

function Row({ label, value, same }: { label: string; value: string; same: boolean }) {
  return (
    <div className="flex items-baseline justify-between gap-3">
      <dt className="text-muted-foreground text-xs">{label}</dt>
      <dd className={same ? 'text-sm' : 'text-sm font-semibold text-[var(--warning)]'}>{value}</dd>
    </div>
  )
}

void Section
