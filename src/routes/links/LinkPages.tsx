import { useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { api, actions, lookup, db } from '@/mocks/api'
import { DemoCredentials } from '@/components/common/DemoCredentials'
import { Pill } from '@/components/common/indicators'
import { Card, CardContent } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group'
import { Skeleton } from '@/components/ui/skeleton'
import { fmtDate, inr, titleCase, REJECTION_REASONS, CATEGORY_LABEL } from '@/lib/format'
import { CheckCircle2, Clock, XCircle, Link2, ArrowRight, ThumbsUp, ThumbsDown, CalendarClock } from 'lucide-react'

/** Index — a directory of live tokens, so the link surfaces can be explored. */
export function LinkIndex() {
  const { data, isLoading } = useQuery({ queryKey: ['links', {}], queryFn: () => api.links({}) })
  const byType = {
    shortlist_response: data?.filter((l) => l.linkTypeCode === 'shortlist_response' && l.state !== 'answered')[0] ?? data?.find((l) => l.linkTypeCode === 'shortlist_response'),
    day_30_check_in: data?.find((l) => l.linkTypeCode === 'day_30_check_in'),
    day_60_check_in: data?.find((l) => l.linkTypeCode === 'day_60_check_in'),
    day_90_retention: data?.filter((l) => l.linkTypeCode === 'day_90_retention' && l.state !== 'answered')[0] ?? data?.find((l) => l.linkTypeCode === 'day_90_retention'),
    timesheet_approval: data?.filter((l) => l.linkTypeCode === 'timesheet_approval' && l.state !== 'answered')[0] ?? data?.find((l) => l.linkTypeCode === 'timesheet_approval'),
  }
  const META: Record<string, { title: string; body: string }> = {
    shortlist_response: { title: 'Shortlist response', body: 'Accept, reject with a reason, or ask for an interview — per candidate.' },
    day_30_check_in: { title: 'Day 30 check-in', body: 'How is the placement going. Signal only — this can never trigger an invoice.' },
    day_60_check_in: { title: 'Day 60 check-in', body: 'The same again, with client intent captured.' },
    day_90_retention: { title: 'Day 90 retention', body: 'One question, one action. This is the permanent billing trigger.' },
    timesheet_approval: { title: 'Timesheet approval', body: 'Approve the period, or query a line with a reason.' },
  }

  return (
    <>
      <div className="mb-5">
        <h1 className="text-xl font-semibold tracking-tight">Client link surfaces</h1>
        <p className="text-muted-foreground mt-1.5 text-sm leading-relaxed">
          There is no client login in Release 1. Every interaction a hospital has with the platform is a
          one-time tokenised link, sent over WhatsApp or email and opened on a phone. One mechanism, five
          configured types.
        </p>
      </div>
      {isLoading ? <Skeleton className="h-64" /> : (
        <div className="space-y-2.5">
          {Object.entries(byType).map(([type, link]) => (
            <Card key={type} className="py-0">
              <CardContent className="py-4">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-sm font-medium">{META[type].title}</p>
                    <p className="text-muted-foreground mt-0.5 text-xs leading-relaxed">{META[type].body}</p>
                  </div>
                  {type === 'day_90_retention' && <Pill tone="info">Billing trigger</Pill>}
                  {type.includes('check_in') && type !== 'day_90_retention' && <Pill tone="muted">Signal only</Pill>}
                </div>
                {link ? (
                  <Button size="sm" className="mt-3 w-full" asChild>
                    <Link to={`/l/${link.token}`}>Open this link <ArrowRight className="size-3.5" /></Link>
                  </Button>
                ) : <p className="text-muted-foreground mt-3 text-xs">No live link of this type right now.</p>}
              </CardContent>
            </Card>
          ))}
        </div>
      )}
      <DemoCredentials
        className="mt-5"
        title="How to use these"
        rows={[{ label: 'Open', value: 'any link above', hint: 'no password needed' }]}
        note="Answering a day-90 link creates an immutable retention record and a billing trigger you can then see in the Ops console under Billing evidence. Answering a timesheet link approves it. Try answering the same link twice — the second submission returns the first answer rather than creating a second."
      />
      <div className="mt-4 text-center">
        <Button variant="ghost" size="sm" asChild><Link to="/board">Back to the Ops console</Link></Button>
      </div>
    </>
  )
}

export function LinkPage() {
  const { token = '' } = useParams()
  const qc = useQueryClient()
  const { data: link, isLoading } = useQuery({ queryKey: ['link', token], queryFn: () => api.linkByToken(token) })
  const [done, setDone] = useState(false)
  const [duplicate, setDuplicate] = useState(false)

  const answer = useMutation({
    mutationFn: (payload: Record<string, unknown>) => actions.answerLink(token, payload),
    onSuccess: (res) => {
      qc.invalidateQueries()
      setDuplicate(res.duplicate)
      setDone(true)
    },
  })

  if (isLoading) return <Skeleton className="h-72 rounded-lg" />
  if (!link) return <StatePage icon={XCircle} title="This link is not valid" body="It may have been reissued. Check the most recent message from Apollo, or reply to it and we will send a new one." />

  const expired = new Date(link.expiresAt) < new Date()
  if (link.state === 'revoked') return <StatePage icon={XCircle} title="This link has been replaced" body="A newer link was issued for the same request. Please use the most recent message from Apollo." />
  if (link.state === 'deemed') return <StatePage icon={Clock} title="This window has closed" body={`No response arrived within ${link.deemedWindowDays} days, so it was treated as agreed under the terms of your contract. Nothing further is needed.`} />
  if (expired && link.state !== 'answered') return <StatePage icon={Clock} title="This link has expired" body="Reply to the message it came from and Apollo will send you a fresh one." />
  if (done || link.state === 'answered') {
    return (
      <StatePage
        icon={CheckCircle2}
        tone="success"
        title={duplicate ? 'You have already answered this' : 'Thank you — your response was received'}
        body={duplicate
          ? 'Your original answer stands. Submitting again does not change it or create a second response.'
          : 'Apollo has it. There is nothing else you need to do.'}
      />
    )
  }

  const recipient = lookup.contact(link.recipientId)

  return (
    <>
      <div className="mb-4">
        <Pill tone="muted"><Link2 className="size-3" /> Secure one-time link</Pill>
        <p className="text-muted-foreground mt-2 text-xs">
          For {recipient?.fullName} at {lookup.clientName(link.clientId)}. Your answer is recorded against your name.
        </p>
      </div>

      {link.linkTypeCode === 'shortlist_response' && <ShortlistPage subjectId={link.subjectId} onSubmit={(r) => answer.mutate({ responses: r })} busy={answer.isPending} />}
      {link.linkTypeCode === 'day_90_retention' && <Day90Page subjectId={link.subjectId} onSubmit={(v) => answer.mutate({ stillThere: v })} busy={answer.isPending} />}
      {(link.linkTypeCode === 'day_30_check_in' || link.linkTypeCode === 'day_60_check_in') && (
        <CheckInPage day={link.linkTypeCode === 'day_30_check_in' ? 30 : 60} subjectId={link.subjectId} onSubmit={(p) => answer.mutate(p)} busy={answer.isPending} />
      )}
      {link.linkTypeCode === 'timesheet_approval' && <TimesheetPage subjectId={link.subjectId} onSubmit={(p) => answer.mutate(p)} busy={answer.isPending} />}
    </>
  )
}

function StatePage({ icon: Icon, title, body, tone }: { icon: typeof CheckCircle2; title: string; body: string; tone?: 'success' }) {
  return (
    <Card className="py-0">
      <CardContent className="flex flex-col items-center py-12 text-center">
        <Icon className={tone === 'success' ? 'mb-4 size-11 text-[var(--success)]' : 'text-muted-foreground mb-4 size-11'} />
        <p className="text-lg font-semibold">{title}</p>
        <p className="text-muted-foreground mt-2 max-w-xs text-sm leading-relaxed">{body}</p>
        <Button variant="ghost" size="sm" className="mt-6" asChild><Link to="/l">Back to the link directory</Link></Button>
      </CardContent>
    </Card>
  )
}

function ShortlistPage({ subjectId, onSubmit, busy }: { subjectId: string; onSubmit: (r: Record<string, { response: string; reason?: string }>) => void; busy: boolean }) {
  const sl = db.shortlists.find((s) => s.id === subjectId)
  const req = sl ? lookup.requisition(sl.requisitionId) : undefined
  const [responses, setResponses] = useState<Record<string, { response: string; reason?: string }>>({})

  if (!sl || !req) return <StatePage icon={XCircle} title="Shortlist not found" body="This link points at a shortlist that no longer exists." />
  const answered = sl.entries.every((e) => responses[e.candidateId])

  return (
    <>
      <Card className="mb-4 py-0">
        <CardContent className="py-5">
          <h1 className="text-lg font-semibold">Candidates for {req.roleTitle}</h1>
          <p className="text-muted-foreground mt-1 text-sm">
            {lookup.location(req.locationId)?.name.split('—')[1]?.trim()} · {req.positionsRequested} position{req.positionsRequested > 1 ? 's' : ''}
          </p>
        </CardContent>
      </Card>

      <div className="space-y-3">
        {sl.entries.map((e) => {
          const c = lookup.candidate(e.candidateId)!
          const r = responses[e.candidateId]
          return (
            <Card key={e.candidateId} className="py-0">
              <CardContent className="py-4">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="font-medium">{c.fullName}</p>
                    <p className="text-muted-foreground text-xs">
                      {c.experienceYears} years · {Object.values(c.attributes).join(' · ')} · {c.city}
                    </p>
                  </div>
                  <Pill tone="info">{CATEGORY_LABEL[c.category]}</Pill>
                </div>
                <div className="mt-3 grid grid-cols-3 gap-1.5">
                  <Button size="sm" variant={r?.response === 'accepted' ? 'default' : 'outline'} onClick={() => setResponses((p) => ({ ...p, [c.id]: { response: 'accepted' } }))}>
                    <ThumbsUp className="size-3.5" /> Accept
                  </Button>
                  <Button size="sm" variant={r?.response === 'interview_requested' ? 'default' : 'outline'} onClick={() => setResponses((p) => ({ ...p, [c.id]: { response: 'interview_requested' } }))}>
                    <CalendarClock className="size-3.5" /> Interview
                  </Button>
                  <Button size="sm" variant={r?.response === 'rejected' ? 'destructive' : 'outline'} onClick={() => setResponses((p) => ({ ...p, [c.id]: { response: 'rejected', reason: REJECTION_REASONS[0] } }))}>
                    <ThumbsDown className="size-3.5" /> Reject
                  </Button>
                </div>
                {r?.response === 'rejected' && (
                  <div className="mt-3 space-y-1.5">
                    <Label className="text-xs">Why? <span className="text-destructive">*</span></Label>
                    <Select value={r.reason} onValueChange={(v) => setResponses((p) => ({ ...p, [c.id]: { response: 'rejected', reason: v } }))}>
                      <SelectTrigger className="w-full"><SelectValue /></SelectTrigger>
                      <SelectContent>{REJECTION_REASONS.map((x) => <SelectItem key={x} value={x}>{x}</SelectItem>)}</SelectContent>
                    </Select>
                  </div>
                )}
              </CardContent>
            </Card>
          )
        })}
      </div>

      <Button className="mt-4 w-full" size="lg" disabled={!answered || busy} onClick={() => onSubmit(responses)}>
        {busy ? 'Sending…' : 'Send my response'}
      </Button>

      <DemoCredentials
        className="mt-4"
        title="What to do here"
        rows={[{ label: 'Each candidate', value: 'Accept, Interview or Reject' }, { label: 'If rejecting', value: 'pick a reason' }]}
        note="Rejection uses the same structured taxonomy Apollo uses internally — that is what makes the reason countable in the stage-loss report and feeds it back into future ranking."
      />
    </>
  )
}

function Day90Page({ subjectId, onSubmit, busy }: { subjectId: string; onSubmit: (v: boolean) => void; busy: boolean }) {
  const p = db.placements.find((x) => x.id === subjectId)
  const c = p ? lookup.candidate(p.candidateId) : undefined
  if (!p || !c) return <StatePage icon={XCircle} title="Placement not found" body="This link points at a placement that no longer exists." />

  return (
    <>
      <Card className="py-0">
        <CardContent className="py-8 text-center">
          <p className="text-muted-foreground text-sm">One question</p>
          <h1 className="mt-2 text-xl leading-snug font-semibold">
            Is {c.fullName} still working at {lookup.location(p.locationId)?.name.split('—')[1]?.trim()}?
          </h1>
          <p className="text-muted-foreground mt-3 text-sm">
            They joined on {fmtDate(p.joiningDate)} — that is 90 days ago.
          </p>
          <div className="mt-7 space-y-2.5">
            <Button className="w-full" size="lg" disabled={busy} onClick={() => onSubmit(true)}>Yes, still with us</Button>
            <Button className="w-full" size="lg" variant="outline" disabled={busy} onClick={() => onSubmit(false)}>No, they have left</Button>
          </div>
        </CardContent>
      </Card>
      <DemoCredentials
        className="mt-4"
        title="What this does"
        rows={[{ label: 'Answer', value: 'Yes, still with us' }]}
        note="This is the only link type that can trigger an invoice. Answering creates an immutable retention record timestamped against your name — which is what makes the resulting invoice defensible in a billing query months later. Day 30 and day 60 look similar but capture signal only, and can never reach the billing path."
      />
    </>
  )
}

function CheckInPage({ day, subjectId, onSubmit, busy }: { day: number; subjectId: string; onSubmit: (p: Record<string, string>) => void; busy: boolean }) {
  const p = db.placements.find((x) => x.id === subjectId)
  const c = p ? lookup.candidate(p.candidateId) : undefined
  const isHome = p ? lookup.client(p.clientId)?.careSetting === 'home_healthcare' : false
  const [answers, setAnswers] = useState<Record<string, string>>({})
  if (!p || !c) return <StatePage icon={XCircle} title="Placement not found" body="This link points at a placement that no longer exists." />

  const QUESTIONS = [
    { key: 'How is it going', options: ['Going well', 'Some concerns', 'Not working out'] },
    { key: 'Attendance', options: ['Regular', 'Occasional absence', 'Frequent absence'] },
    ...(isHome ? [] : [{ key: 'Preceptor assigned', options: ['Yes', 'Not yet'] }]),
    { key: 'Still employed', options: ['Yes', 'No'] },
  ]

  return (
    <>
      <Card className="mb-4 py-0">
        <CardContent className="py-5">
          <Pill tone="muted">Day {day} · signal only</Pill>
          <h1 className="mt-2.5 text-lg font-semibold">How is {c.fullName} getting on?</h1>
          <p className="text-muted-foreground mt-1 text-sm">
            {lookup.location(p.locationId)?.name.split('—')[1]?.trim()} · joined {fmtDate(p.joiningDate)}
          </p>
        </CardContent>
      </Card>
      <div className="space-y-3">
        {QUESTIONS.map((q) => (
          <Card key={q.key} className="py-0"><CardContent className="py-4">
            <Label className="text-sm">{q.key}</Label>
            <RadioGroup className="mt-2.5 space-y-2" value={answers[q.key]} onValueChange={(v) => setAnswers((p) => ({ ...p, [q.key]: v }))}>
              {q.options.map((o) => (
                <label key={o} className="flex cursor-pointer items-center gap-2.5 text-sm"><RadioGroupItem value={o} /> {o}</label>
              ))}
            </RadioGroup>
          </CardContent></Card>
        ))}
      </div>
      <Button className="mt-4 w-full" size="lg" disabled={Object.keys(answers).length < QUESTIONS.length || busy} onClick={() => onSubmit(answers)}>
        {busy ? 'Sending…' : 'Send my answers'}
      </Button>
      <DemoCredentials
        className="mt-4"
        rows={[{ label: 'Answer', value: 'all four questions' }]}
        note={isHome
          ? 'This is a home healthcare placement, so the preceptor and accommodation questions are not asked — neither exists in a patient’s home.'
          : 'Day 30 and day 60 capture signal only. They cannot create a billing trigger, and the flag that would allow it is not editable on these types.'}
      />
    </>
  )
}

function TimesheetPage({ subjectId, onSubmit, busy }: { subjectId: string; onSubmit: (p: Record<string, unknown>) => void; busy: boolean }) {
  const t = db.timesheets.find((x) => x.id === subjectId)
  const [querying, setQuerying] = useState(false)
  const [reason, setReason] = useState('')
  if (!t) return <StatePage icon={XCircle} title="Timesheet not found" body="This link points at a timesheet that no longer exists." />

  return (
    <>
      <Card className="mb-4 py-0">
        <CardContent className="py-5">
          <h1 className="text-lg font-semibold">Timesheet for approval</h1>
          <p className="text-muted-foreground mt-1 text-sm">
            {lookup.clientName(t.clientId)} · {fmtDate(t.periodStart)} – {fmtDate(t.periodEnd)}
          </p>
          <div className="mt-4 flex items-baseline justify-between border-t pt-4">
            <div><p className="text-muted-foreground text-xs">Hours</p><p className="text-xl font-semibold tabular-nums">{t.totalHours}</p></div>
            <div className="text-right"><p className="text-muted-foreground text-xs">Value</p><p className="text-xl font-semibold tabular-nums">{inr(t.totalValue)}</p></div>
          </div>
        </CardContent>
      </Card>

      <Card className="mb-4">
        <CardContent className="py-4">
          <p className="mb-2.5 text-sm font-semibold">Shifts worked</p>
          <div className="space-y-2">
            {t.lines.slice(0, 8).map((l) => (
              <div key={l.id} className="flex items-center justify-between gap-2 border-b pb-2 text-sm last:border-0 last:pb-0">
                <div className="min-w-0">
                  <p className="truncate">{lookup.candidateName(l.candidateId)}</p>
                  <p className="text-muted-foreground text-xs">{fmtDate(l.shiftDate)} · {l.hours}h</p>
                </div>
                <span className="shrink-0 tabular-nums">{inr(l.value)}</span>
              </div>
            ))}
            {t.lines.length > 8 && <p className="text-muted-foreground text-xs">+{t.lines.length - 8} more shifts</p>}
          </div>
        </CardContent>
      </Card>

      {querying ? (
        <Card className="py-0"><CardContent className="space-y-3 py-4">
          <Label>What is wrong with it?</Label>
          <Textarea rows={3} value={reason} onChange={(e) => setReason(e.target.value)} placeholder="Tell Apollo which line and why" />
          <div className="flex gap-2">
            <Button variant="outline" className="flex-1" onClick={() => setQuerying(false)}>Back</Button>
            <Button className="flex-1" disabled={!reason || busy} onClick={() => onSubmit({ decision: 'query', reason })}>Send query</Button>
          </div>
        </CardContent></Card>
      ) : (
        <div className="space-y-2.5">
          <Button className="w-full" size="lg" disabled={busy} onClick={() => onSubmit({ decision: 'approve' })}>Approve this timesheet</Button>
          <Button className="w-full" size="lg" variant="outline" onClick={() => setQuerying(true)}>Query a line</Button>
        </div>
      )}

      <DemoCredentials
        className="mt-4"
        rows={[{ label: 'Try', value: 'Approve this timesheet' }, { label: 'Or', value: 'Query a line', hint: 'routes back to Apollo' }]}
        note={`If nobody answers, this is treated as approved after ${t.approvalWindowDays} days — the ${t.approvalWindowSource === 'client' ? 'window your contract sets' : 'platform default, because no window is configured for this client'}. Either way the invoice can be raised, and the two paths are visibly distinguished in Apollo's records.`}
      />
    </>
  )
}

void titleCase
