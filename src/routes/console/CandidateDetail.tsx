import { useState } from 'react'
import { useParams } from 'react-router-dom'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { api, actions, db } from '@/mocks/api'
import { PageHeader, KeyValue, SpecNote } from '@/components/common/page'
import { StatusBadge, Pill, ConfidenceMeter, TrafficLight, PendencyChip } from '@/components/common/indicators'
import { ActivityTrail } from '@/components/common/activity-trail'
import { DemoCredentials } from '@/components/common/DemoCredentials'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import { Avatar, AvatarFallback } from '@/components/ui/avatar'
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { toast } from 'sonner'
import { CATEGORY_LABEL, fmtDate, fmtDateTime, initials, titleCase, relative } from '@/lib/format'
import { FileText, RefreshCw, ShieldAlert, Check, X, Bell } from 'lucide-react'

export default function CandidateDetail() {
  const { id = '' } = useParams()
  const { data: c, isLoading } = useQuery({ queryKey: ['candidate', id], queryFn: () => api.candidate(id) })
  const { data: cases } = useQuery({ queryKey: ['verificationFor', id], queryFn: () => api.verificationFor(id) })

  if (isLoading) return <div className="space-y-4"><Skeleton className="h-10 w-64" /><Skeleton className="h-48" /></div>
  if (!c) return <p className="text-muted-foreground">Candidate not found.</p>

  return (
    <>
      <PageHeader
        breadcrumb={[{ label: 'Candidates', to: '/candidates' }, { label: c.fullName }]}
        title={c.fullName}
        badge={<><StatusBadge status={c.profileState} /><Pill tone="info">{CATEGORY_LABEL[c.category]}</Pill>{c.isRetainedPool && <Pill tone="muted">Retained pool</Pill>}</>}
        description={`${c.reference} · ${c.city}, ${c.state} · ${c.experienceYears} years experience`}
      />

      <div className="mb-5 grid gap-3 md:grid-cols-4">
        <Card className="gap-0 py-4"><CardContent className="flex items-center gap-3 px-4">
          <Avatar className="size-11"><AvatarFallback className="bg-primary/10 text-primary">{initials(c.fullName)}</AvatarFallback></Avatar>
          <div className="min-w-0">
            <p className="truncate text-sm font-medium">{c.phone}</p>
            <p className="text-muted-foreground truncate text-xs">{c.email}</p>
          </div>
        </CardContent></Card>
        <Card className="gap-0 py-4"><CardContent className="px-4">
          <p className="text-muted-foreground text-xs">Supply base</p>
          <div className="mt-1.5 flex flex-wrap gap-1">
            {c.bases.map((b) => <Pill key={b} tone={b === 'base_b' ? 'neutral' : 'muted'}>{b === 'base_a' ? 'Base A · permanent' : 'Base B · shift'}</Pill>)}
          </div>
        </CardContent></Card>
        <Card className="gap-0 py-4"><CardContent className="px-4">
          <p className="text-muted-foreground text-xs">Availability confidence</p>
          <div className="mt-2"><ConfidenceMeter value={c.availabilityConfidence} lastConfirmed={c.availabilityLastConfirmedAt} /></div>
          <p className="text-muted-foreground mt-1.5 text-xs">{c.availabilityPayload}</p>
        </CardContent></Card>
        <Card className="gap-0 py-4"><CardContent className="px-4">
          <p className="text-muted-foreground text-xs">Last confirmed</p>
          <p className="mt-1 text-lg font-semibold">{c.availabilityLastConfirmedAt ? relative(c.availabilityLastConfirmedAt) : 'Never'}</p>
          <p className="text-muted-foreground text-xs">Written by the engagement module, read by ranking</p>
        </CardContent></Card>
      </div>

      <Tabs defaultValue="profile">
        <TabsList className="mb-4 flex-wrap">
          <TabsTrigger value="profile">Profile</TabsTrigger>
          <TabsTrigger value="credentials">Credentials</TabsTrigger>
          <TabsTrigger value="verification">Verification</TabsTrigger>
          <TabsTrigger value="documents">Documents</TabsTrigger>
          <TabsTrigger value="contact">Contact history</TabsTrigger>
          <TabsTrigger value="consent">Consent</TabsTrigger>
          <TabsTrigger value="activity">Activity</TabsTrigger>
        </TabsList>

        <TabsContent value="profile">
          <Card><CardContent className="pt-6">
            <KeyValue items={[
              { label: 'Category', value: CATEGORY_LABEL[c.category] },
              { label: 'Experience', value: `${c.experienceYears} years` },
              { label: 'Location', value: `${c.city}, ${c.state}` },
              { label: 'Source', value: titleCase(c.source) },
              { label: 'Registered', value: fmtDate(c.createdAt) },
              { label: 'Clinical & communication rating', value: <span className="text-muted-foreground">Present and unpopulated — no producing system exists</span> },
            ]} />
            <div className="mt-6 border-t pt-5">
              <p className="mb-3 text-sm font-semibold">Category attributes</p>
              <div className="flex flex-wrap gap-2">
                {Object.entries(c.attributes).map(([k, v]) => <Pill key={k} tone="neutral">{titleCase(k)}: <strong className="ml-1">{v}</strong></Pill>)}
              </div>
            </div>
            <div className="mt-6 border-t pt-5">
              <p className="mb-3 text-sm font-semibold">Certifications</p>
              {c.certifications.length ? (
                <ul className="space-y-2">
                  {c.certifications.map((ct) => (
                    <li key={ct.id} className="flex items-center justify-between gap-3 text-sm">
                      <span>{ct.name} <span className="text-muted-foreground">· {ct.provider}</span></span>
                      <span className="text-muted-foreground text-xs">{fmtDate(ct.completedOn)} · {ct.source === 'external' ? 'From an outside system' : 'Entered by hand'}</span>
                    </li>
                  ))}
                </ul>
              ) : <p className="text-muted-foreground text-sm">None recorded. Certifications can be added by hand — nothing here requires the LMS to exist.</p>}
            </div>
          </CardContent></Card>
        </TabsContent>

        <TabsContent value="credentials">
          <Card><CardContent className="pt-6">
            <div className="space-y-3">
              {c.credentials.map((cr) => {
                const expiring = new Date(cr.validTo) < new Date(Date.now() + 60 * 86400000)
                return (
                  <div key={cr.id} className="flex flex-wrap items-center gap-3 rounded-md border p-3.5">
                    <div className="min-w-[200px] flex-1">
                      <p className="text-sm font-medium">{cr.credentialType}</p>
                      <p className="text-muted-foreground text-xs">{cr.issuer} · {cr.registrationNumber}</p>
                    </div>
                    <div className="text-sm">
                      <p className="text-muted-foreground text-xs">Valid to</p>
                      <p className={expiring ? 'text-[var(--warning)] font-medium' : ''}>{fmtDate(cr.validTo)}</p>
                    </div>
                    <Pill tone="muted">{titleCase(cr.verificationMethod)}</Pill>
                    <TrafficLight outcome={cr.outcome} />
                    <StatusBadge status={cr.state} />
                  </div>
                )
              })}
            </div>
            <SpecNote>
              One shared credential object across both supply bases, never duplicated per base. An expired
              credential is a distinct state from a missing one, and ranking treats the two differently.
            </SpecNote>
          </CardContent></Card>
        </TabsContent>

        <TabsContent value="verification"><VerificationPanel candidateId={id} cases={cases} /></TabsContent>

        <TabsContent value="documents"><DocumentsPanel candidateId={id} /></TabsContent>

        <TabsContent value="contact">
          <Card><CardContent className="pt-6">
            <ContactHistory candidateId={id} />
          </CardContent></Card>
        </TabsContent>

        <TabsContent value="consent">
          <Card><CardContent className="pt-6">
            <KeyValue items={[
              { label: 'Consent basis', value: <Pill tone={c.consentBasis === 'migrated_unverified' ? 'warning' : 'success'}>{titleCase(c.consentBasis)}</Pill> },
              { label: 'Data processing', value: c.consentBasis === 'migrated_unverified' ? '— not established' : `Granted ${fmtDate(c.createdAt)} · notice v2 · app` },
              { label: 'Verification checks', value: c.consentBasis === 'migrated_unverified' ? '— not established' : `Granted ${fmtDate(c.createdAt)} · notice v1 · app` },
              { label: 'Residency', value: 'ap-south-1 (Mumbai) — including backups' },
            ]} />
            {c.consentBasis === 'migrated_unverified' && (
              <div className="border-[var(--warning)]/40 bg-[color-mix(in_oklab,var(--warning)_10%,transparent)] mt-4 rounded-md border p-3.5 text-sm">
                <p className="font-medium">Excluded from cadence contact</p>
                <p className="text-muted-foreground mt-1 text-xs leading-relaxed">
                  This candidate came across in the CPAL migration and never consented through this platform.
                  Until Apollo legal confirms the basis, they are suppressed from every cadence run and appear
                  on the consent gap report rather than being contacted on an assumption.
                </p>
              </div>
            )}
            <SpecNote>Consent is captured before personal data is stored, and separately before any verification check is dispatched. The adapter layer refuses to call a registry without it.</SpecNote>
          </CardContent></Card>
        </TabsContent>

        <TabsContent value="activity">
          <Card><CardContent className="pt-6"><ActivityTrail entityType="candidate" entityId={id} /></CardContent></Card>
        </TabsContent>
      </Tabs>
    </>
  )
}

function VerificationPanel({ candidateId, cases }: { candidateId: string; cases?: Array<{ id: string; checkType: string; state: string; outcome?: 'green' | 'amber' | 'red'; pendencyCause?: string; pendencySince?: string; registryAnswer?: string; overridden: boolean; overrideReason?: string }> }) {
  const qc = useQueryClient()
  const [overrideOf, setOverrideOf] = useState<string | null>(null)
  const [outcome, setOutcome] = useState<'green' | 'amber' | 'red'>('green')
  const [reason, setReason] = useState('')
  const [err, setErr] = useState<string | null>(null)

  const invalidate = () => {
    qc.invalidateQueries({ queryKey: ['verificationFor', candidateId] })
    qc.invalidateQueries({ queryKey: ['verificationQueue'] })
    qc.invalidateQueries({ queryKey: ['audit', 'candidate', candidateId] })
  }
  const rerun = useMutation({ mutationFn: (cid: string) => actions.rerunCheck(cid), onSuccess: () => { invalidate(); toast.success('Re-run dispatched through the adapter interface.') } })
  const override = useMutation({
    mutationFn: () => actions.overrideVerification(overrideOf!, outcome, reason),
    onSuccess: () => { invalidate(); setOverrideOf(null); setReason(''); toast.success('Override recorded with its reason in the audit trail.') },
    onError: (e) => setErr((e as Error).message),
  })

  return (
    <Card><CardContent className="pt-6">
      <div className="space-y-3">
        {cases?.map((v) => (
          <div key={v.id} className="flex flex-wrap items-center gap-3 rounded-md border p-3.5">
            <div className="min-w-[170px] flex-1">
              <p className="text-sm font-medium">{v.checkType}</p>
              {v.registryAnswer && <p className="text-muted-foreground text-xs">{v.registryAnswer}</p>}
              {v.overridden && <p className="text-[var(--warning)] text-xs">Overridden: {v.overrideReason}</p>}
            </div>
            <PendencyChip cause={v.pendencyCause} since={v.pendencySince} />
            <TrafficLight outcome={v.outcome} />
            <StatusBadge status={v.state} />
            <div className="flex gap-1.5">
              <Button variant="ghost" size="sm" onClick={() => rerun.mutate(v.id)}><RefreshCw className="size-3.5" /></Button>
              <Button variant="ghost" size="sm" onClick={() => setOverrideOf(v.id)}><ShieldAlert className="size-3.5" /></Button>
            </div>
          </div>
        ))}
        {!cases?.length && <p className="text-muted-foreground text-sm">No checks have been opened for this candidate.</p>}
      </div>
      <SpecNote>
        Every check returns green, amber or red on the same schema whichever registry answered — including the
        ones with no API at all, which resolve to document plus a person behind the same interface. A red
        outcome does not delete the candidate; they move to the retained pool.
      </SpecNote>

      <Dialog open={!!overrideOf} onOpenChange={(v) => !v && setOverrideOf(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Override this check</DialogTitle>
            <DialogDescription>A manual override requires a reason and is written to the audit trail.</DialogDescription>
          </DialogHeader>
          <div className="space-y-3">
            <div className="space-y-1.5">
              <Label>Outcome</Label>
              <Select value={outcome} onValueChange={(v) => setOutcome(v as 'green' | 'amber' | 'red')}>
                <SelectTrigger className="w-full"><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="green">Green — verified</SelectItem>
                  <SelectItem value="amber">Amber — flagged</SelectItem>
                  <SelectItem value="red">Red — rejected</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label>Reason <span className="text-destructive">*</span></Label>
              <Textarea rows={2} value={reason} onChange={(e) => { setReason(e.target.value); setErr(null) }} />
            </div>
            {err && <p className="text-destructive text-sm">{err}</p>}
            <DemoCredentials
              rows={[{ label: 'Outcome', value: 'Green — verified' }, { label: 'Reason', value: 'Physical certificate verified at the branch' }]}
              note="The overall verification state is derived from the check set by a stated rule, not by a verifier's judgement alone — which is why the override is recorded per check, not on the candidate."
            />
          </div>
          <DialogFooter>
            <Button variant="ghost" onClick={() => setOverrideOf(null)}>Cancel</Button>
            <Button onClick={() => override.mutate()} disabled={override.isPending}>Record override</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </CardContent></Card>
  )
}

function DocumentsPanel({ candidateId }: { candidateId: string }) {
  const qc = useQueryClient()
  const { data: c } = useQuery({ queryKey: ['candidate', candidateId], queryFn: () => api.candidate(candidateId) })
  const review = useMutation({
    mutationFn: ({ docId, decision, reason }: { docId: string; decision: 'accept' | 'reject'; reason?: string }) => actions.reviewDocument(candidateId, docId, decision, reason),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['candidate', candidateId] }); toast.success('Document reviewed.') },
    onError: (e) => toast.error((e as Error).message),
  })

  return (
    <div className="space-y-4">
      {c?.documents.map((d) => (
        <Card key={d.id}>
          <CardHeader className="flex-row items-center justify-between gap-3 space-y-0">
            <div>
              <CardTitle className="text-sm">{d.documentType}</CardTitle>
              <p className="text-muted-foreground mt-0.5 text-xs">{d.fileName} · uploaded {fmtDate(d.uploadedAt)}</p>
            </div>
            <StatusBadge status={d.reviewState} />
          </CardHeader>
          <CardContent>
            <div className="grid gap-4 md:grid-cols-2">
              <div className="bg-muted flex min-h-44 items-center justify-center rounded-md border">
                <div className="text-center">
                  <FileText className="text-muted-foreground mx-auto size-8" />
                  <p className="text-muted-foreground mt-2 text-xs">{d.fileName}</p>
                  <p className="text-muted-foreground text-[11px]">Scanned · stored in ap-south-1</p>
                </div>
              </div>
              <div>
                <p className="mb-2 text-xs font-semibold">Extracted values</p>
                {d.extracted ? (
                  <dl className="space-y-2">
                    {Object.entries(d.extracted).map(([k, v]) => (
                      <div key={k} className="flex items-baseline justify-between gap-3">
                        <dt className="text-muted-foreground text-xs">{k}</dt>
                        <dd className="flex items-center gap-2">
                          <span className="text-sm">{v.value}</span>
                          <Pill tone={v.confidence < 0.75 ? 'warning' : 'muted'}>{(v.confidence * 100).toFixed(0)}%</Pill>
                        </dd>
                      </div>
                    ))}
                  </dl>
                ) : <p className="text-muted-foreground text-sm">No extraction — this type is stored, not read.</p>}
                {d.rejectionReason && <p className="text-destructive mt-3 text-xs">Rejected: {d.rejectionReason}</p>}
                <div className="mt-4 flex gap-2">
                  <Button size="sm" onClick={() => review.mutate({ docId: d.id, decision: 'accept' })}><Check className="size-3.5" /> Accept</Button>
                  <Button variant="outline" size="sm" onClick={() => review.mutate({ docId: d.id, decision: 'reject', reason: 'Image too blurred to read the number' })}><X className="size-3.5" /> Reject</Button>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>
      ))}
      <SpecNote>
        Extracted fields are shown against the source document, never in isolation, and low-confidence values are
        visually distinguished. A correction keeps the original machine value so OCR accuracy stays measurable.
      </SpecNote>
    </div>
  )
}

function ContactHistory({ candidateId }: { candidateId: string }) {
  const name = db.candidates.find((c) => c.id === candidateId)?.fullName
  const msgs = db.messages.filter((m) => m.recipientName === name).slice(0, 10)
  return (
    <>
      {msgs.length ? (
        <ol className="space-y-3">
          {msgs.map((m) => (
            <li key={m.id} className="flex flex-wrap items-start gap-3 rounded-md border p-3">
              <Bell className="text-muted-foreground mt-0.5 size-4 shrink-0" />
              <div className="min-w-[200px] flex-1">
                <p className="text-sm">{m.body}</p>
                <p className="text-muted-foreground mt-1 text-xs">
                  {titleCase(m.channel)} · caused by <code className="bg-muted rounded px-1">{m.cause}</code> · {fmtDateTime(m.queuedAt)}
                </p>
              </div>
              <StatusBadge status={m.status} />
            </li>
          ))}
        </ol>
      ) : <p className="text-muted-foreground text-sm">Nothing sent to this candidate yet.</p>}
      <SpecNote>
        Every contact attempt across all channels appears in one chronological view, each attributable to the
        cadence rule that caused it — which is what makes over-contact diagnosable rather than anecdotal.
      </SpecNote>
    </>
  )
}
