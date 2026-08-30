import { useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { appApi, setCandidateSession } from '@/mocks/api'
import { AppScreen, OfflineBanner } from '@/components/layout/MobileFrame'
import { DemoCredentials } from '@/components/common/DemoCredentials'
import { StatusBadge, Pill, ConfidenceMeter, TrafficLight } from '@/components/common/indicators'
import { Card, CardContent } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Switch } from '@/components/ui/switch'
import { Skeleton } from '@/components/ui/skeleton'
import { Label } from '@/components/ui/label'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { Progress } from '@/components/ui/progress'
import { Slider } from '@/components/ui/slider'
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog'
import { toast } from 'sonner'
import { fmtDate, fmtDateShort, inr, relative, titleCase, CATEGORY_LABEL } from '@/lib/format'
import {
  MapPin, Clock, IndianRupee, ChevronRight, CalendarCheck, Bell, FileText,
  LogIn, LogOut, CheckCircle2, Wallet, ShieldCheck, Upload, Sparkles, WifiOff,
} from 'lucide-react'

export function AppHome() {
  const { data: me } = useQuery({ queryKey: ['app.me'], queryFn: appApi.me })
  const { data: shifts } = useQuery({ queryKey: ['app.shifts'], queryFn: appApi.shifts })
  const { data: apps } = useQuery({ queryKey: ['app.applications'], queryFn: appApi.applications })
  const accepted = shifts?.filter((s) => s.accepted) ?? []
  const stale = (me?.availabilityConfidence ?? 1) < 0.5

  return (
    <AppScreen padded={false}>
      <div className="px-4 pt-5 pb-4">
        <p className="text-muted-foreground text-sm">Good morning</p>
        <h1 className="text-2xl font-semibold tracking-tight">{me?.fullName.split(' ')[0]}</h1>
        <div className="mt-1.5 flex flex-wrap items-center gap-2">
          {me && <Pill tone="info">{CATEGORY_LABEL[me.category]}</Pill>}
          {me?.bases.map((b) => <Pill key={b} tone="muted">{b === 'base_a' ? 'Permanent pool' : 'Shift pool'}</Pill>)}
        </div>
      </div>

      {stale && (
        <div className="px-4 pb-4">
          <Card className="border-primary/40 bg-primary/5 py-0">
            <CardContent className="py-4">
              <p className="text-sm font-medium">Are you available this week?</p>
              <p className="text-muted-foreground mt-1 text-xs leading-relaxed">
                We have not heard from you in a while, so you are dropping down the list for new shifts. One tap fixes it.
              </p>
              <Button size="sm" className="mt-3 w-full" asChild><Link to="/app/availability">Update my availability</Link></Button>
            </CardContent>
          </Card>
        </div>
      )}

      <div className="space-y-4 px-4 pb-6">
        <Section title="Your next shifts" href="/app/shifts">
          {accepted.length ? accepted.slice(0, 2).map((s) => (
            <Link key={s.id} to="/app/check-in" className="block">
              <Card className="py-0"><CardContent className="flex items-center gap-3 py-3.5">
                <div className="bg-primary/10 text-primary flex size-11 shrink-0 flex-col items-center justify-center rounded-lg">
                  <span className="text-[10px] leading-none">{fmtDateShort(s.date).split(' ')[1]}</span>
                  <span className="text-base leading-tight font-semibold">{fmtDateShort(s.date).split(' ')[0]}</span>
                </div>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-medium">{s.clientName}</p>
                  <p className="text-muted-foreground truncate text-xs">{s.startsAt}–{s.endsAt} · {s.location.split('—')[1]?.trim()}</p>
                </div>
                <ChevronRight className="text-muted-foreground size-4 shrink-0" />
              </CardContent></Card>
            </Link>
          )) : <EmptyRow text="No shifts accepted yet. Browse what is available near you." />}
        </Section>

        <Section title="Your applications" href="/app/applications">
          {apps?.slice(0, 2).map((a) => (
            <Card key={a.id} className="py-0"><CardContent className="flex items-center gap-3 py-3.5">
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-medium">{a.jobTitle}</p>
                <p className="text-muted-foreground truncate text-xs">{a.clientName} · {relative(a.updatedAt)}</p>
              </div>
              <StatusBadge status={a.stage} />
            </CardContent></Card>
          ))}
        </Section>

        <Section title="Your profile">
          <Card className="py-0"><CardContent className="space-y-3 py-4">
            <div className="flex items-center justify-between gap-3">
              <span className="text-sm">Availability freshness</span>
              {me && <ConfidenceMeter value={me.availabilityConfidence} lastConfirmed={me.availabilityLastConfirmedAt} />}
            </div>
            <div className="flex items-center justify-between gap-3">
              <span className="text-sm">Council registration</span>
              <TrafficLight outcome={me?.credentials[0]?.outcome} />
            </div>
            <div className="flex items-center justify-between gap-3">
              <span className="text-sm">Documents</span>
              <Pill tone="muted">{me?.documents.filter((d) => d.reviewState === 'accepted').length} of {me?.documents.length} accepted</Pill>
            </div>
          </CardContent></Card>
        </Section>

        <DemoCredentials tone="tip"
          title="Try this"
          rows={[
            { label: 'Shifts', value: 'Accept two on the same day', hint: 'the clash is blocked' },
            { label: 'Check-in', value: 'Toggle offline mode', hint: 'syncs with the original time' },
            { label: 'Availability', value: 'Update it', hint: 'freshness resets to full' },
          ]}
          note="Everything you do here changes the same in-memory store the Ops console reads, so an availability update really does move you up the ranked list."
        />
      </div>
    </AppScreen>
  )
}

function Section({ title, href, children }: { title: string; href?: string; children: React.ReactNode }) {
  return (
    <section>
      <div className="mb-2 flex items-center justify-between">
        <h2 className="text-sm font-semibold">{title}</h2>
        {href && <Link to={href} className="text-primary text-xs">See all</Link>}
      </div>
      <div className="space-y-2">{children}</div>
    </section>
  )
}

function EmptyRow({ text }: { text: string }) {
  return <p className="text-muted-foreground rounded-lg border border-dashed p-4 text-center text-xs">{text}</p>
}

export function AppJobs() {
  const { data, isLoading } = useQuery({ queryKey: ['app.jobs'], queryFn: appApi.jobs })
  return (
    <AppScreen title="Jobs" subtitle="Permanent roles matching your category">
      {isLoading ? <div className="space-y-2">{[1, 2, 3].map((i) => <Skeleton key={i} className="h-24 rounded-lg" />)}</div> : (
        <div className="space-y-2.5">
          {data?.map((j) => (
            <Link key={j.id} to={`/app/jobs/${j.id}`} className="block">
              <Card className="py-0"><CardContent className="py-3.5">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="text-sm font-medium">{j.roleTitle}</p>
                    <p className="text-muted-foreground text-xs">{j.clientName}</p>
                  </div>
                  {j.applied && <Pill tone="success">Applied</Pill>}
                </div>
                <div className="text-muted-foreground mt-2.5 flex flex-wrap items-center gap-3 text-xs">
                  <span className="flex items-center gap-1"><MapPin className="size-3" /> {j.location}</span>
                  <span className="flex items-center gap-1"><IndianRupee className="size-3" /> {j.ctcRange}</span>
                  <span>{relative(j.postedAt)}</span>
                </div>
              </CardContent></Card>
            </Link>
          ))}
        </div>
      )}
      <DemoCredentials tone="tip" className="mt-4" rows={[{ label: 'Tap', value: 'any job', hint: 'then apply' }]} note="You only see jobs matching your category and credential state. Whether the hospital is named is a per-client preference — some clients prefer not to be listed." />
    </AppScreen>
  )
}

export function AppJobDetail() {
  const { id = '' } = useParams()
  const qc = useQueryClient()
  const { data } = useQuery({ queryKey: ['app.jobs'], queryFn: appApi.jobs })
  const job = data?.find((j) => j.id === id)
  const apply = useMutation({ mutationFn: () => appApi.applyToJob(id), onSuccess: () => { qc.invalidateQueries({ queryKey: ['app.jobs'] }); toast.success('Applied. You can track this under Applications.') } })

  if (!job) return <AppScreen title="Job" back="/app/jobs"><Skeleton className="h-40" /></AppScreen>

  return (
    <AppScreen title={job.roleTitle} back="/app/jobs" subtitle={job.clientName}>
      <div className="space-y-4">
        <div className="flex flex-wrap gap-2">
          <Pill tone="info">{CATEGORY_LABEL[job.category]}</Pill>
          <Pill tone="muted"><MapPin className="size-3" /> {job.location}</Pill>
          <Pill tone="muted"><IndianRupee className="size-3" /> {job.ctcRange}</Pill>
        </div>
        <div>
          <p className="mb-1.5 text-sm font-semibold">About the role</p>
          <p className="text-muted-foreground text-sm leading-relaxed">{job.description}</p>
        </div>
        <div>
          <p className="mb-1.5 text-sm font-semibold">What you will need</p>
          <ul className="space-y-1.5">
            {job.requirements.map((r) => (
              <li key={r} className="flex items-start gap-2 text-sm"><CheckCircle2 className="text-muted-foreground mt-0.5 size-3.5 shrink-0" />{r}</li>
            ))}
          </ul>
        </div>
        <Button className="w-full" size="lg" disabled={job.applied || apply.isPending} onClick={() => apply.mutate()}>
          {job.applied ? 'Applied' : apply.isPending ? 'Applying…' : 'Apply for this role'}
        </Button>
        <DemoCredentials tone="tip" rows={[{ label: 'Tap', value: 'Apply for this role' }]} note="Applying creates a record the recruiter sees on the requisition, and you appear in the ranked list for it." />
      </div>
    </AppScreen>
  )
}

export function AppShifts() {
  const qc = useQueryClient()
  const { data, isLoading } = useQuery({ queryKey: ['app.shifts'], queryFn: appApi.shifts })
  const accept = useMutation({
    mutationFn: (id: string) => appApi.acceptShift(id),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['app.shifts'] }); toast.success('Shift accepted. It is now assigned to you.') },
    onError: (e) => toast.error((e as Error).message),
  })
  const decline = useMutation({ mutationFn: (id: string) => appApi.declineShift(id), onSuccess: () => { qc.invalidateQueries({ queryKey: ['app.shifts'] }); toast.success('Released.') } })

  const accepted = data?.filter((s) => s.accepted) ?? []
  const available = data?.filter((s) => !s.accepted && !s.full) ?? []

  return (
    <AppScreen title="Shifts" subtitle="Within your travel radius">
      {isLoading ? <div className="space-y-2">{[1, 2, 3].map((i) => <Skeleton key={i} className="h-24 rounded-lg" />)}</div> : (
        <div className="space-y-5">
          {accepted.length > 0 && (
            <section>
              <h2 className="mb-2 text-sm font-semibold">Accepted</h2>
              <div className="space-y-2">
                {accepted.map((s) => (
                  <Card key={s.id} className="border-primary/40 py-0"><CardContent className="py-3.5">
                    <ShiftRow s={s} />
                    <div className="mt-3 flex gap-2">
                      <Button size="sm" className="flex-1" asChild><Link to="/app/check-in">Check in</Link></Button>
                      <Button size="sm" variant="outline" onClick={() => decline.mutate(s.id)}>Release</Button>
                    </div>
                  </CardContent></Card>
                ))}
              </div>
            </section>
          )}
          <section>
            <h2 className="mb-2 text-sm font-semibold">Available near you</h2>
            <div className="space-y-2">
              {available.map((s) => (
                <Card key={s.id} className="py-0"><CardContent className="py-3.5">
                  <ShiftRow s={s} />
                  <Button size="sm" className="mt-3 w-full" onClick={() => accept.mutate(s.id)} disabled={accept.isPending}>Accept this shift</Button>
                </CardContent></Card>
              ))}
              {!available.length && <EmptyRow text="Nothing available in your radius right now." />}
            </div>
          </section>
        </div>
      )}
      <DemoCredentials tone="tip"
        className="mt-4"
        rows={[{ label: 'Try', value: 'Accept two shifts on the same date' }]}
        note="A clash is blocked rather than accepted and sorted out later. A shift someone else fills disappears from the list without an error."
      />
    </AppScreen>
  )
}

function ShiftRow({ s }: { s: { clientName: string; location: string; date: string; startsAt: string; endsAt: string; rate: number; distanceKm: number; visitAddress?: string } }) {
  return (
    <>
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <p className="text-sm font-medium">{s.clientName}</p>
          <p className="text-muted-foreground text-xs">{s.location.split('—')[1]?.trim() ?? s.location}</p>
        </div>
        <Badge variant="secondary" className="shrink-0 tabular-nums">{inr(s.rate)}</Badge>
      </div>
      <div className="text-muted-foreground mt-2 flex flex-wrap items-center gap-3 text-xs">
        <span className="flex items-center gap-1"><CalendarCheck className="size-3" /> {fmtDate(s.date)}</span>
        <span className="flex items-center gap-1"><Clock className="size-3" /> {s.startsAt}–{s.endsAt}</span>
        <span className="flex items-center gap-1"><MapPin className="size-3" /> {s.distanceKm} km</span>
      </div>
      {s.visitAddress && <p className="text-muted-foreground mt-1.5 text-xs">Visit address: {s.visitAddress}</p>}
    </>
  )
}

export function AppApplications() {
  const qc = useQueryClient()
  const { data, isLoading } = useQuery({ queryKey: ['app.applications'], queryFn: appApi.applications })
  const confirm = useMutation({ mutationFn: (slot: string) => appApi.confirmInterview(slot), onSuccess: () => { qc.invalidateQueries({ queryKey: ['app.applications'] }); toast.success('Interview confirmed.') } })
  const acceptOffer = useMutation({ mutationFn: () => appApi.acceptOffer(), onSuccess: () => { qc.invalidateQueries({ queryKey: ['app.applications'] }); toast.success('Offer accepted. Apollo will be in touch about joining.') } })

  return (
    <AppScreen title="Applications" subtitle="Where each one has got to">
      {isLoading ? <Skeleton className="h-40" /> : (
        <div className="space-y-3">
          {data?.map((a) => (
            <Card key={a.id} className="py-0"><CardContent className="py-4">
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <p className="text-sm font-medium">{a.jobTitle}</p>
                  <p className="text-muted-foreground text-xs">{a.clientName}</p>
                </div>
                <StatusBadge status={a.stage} />
              </div>
              <Stages current={a.stage} />

              {a.interview && (
                <div className="bg-muted/50 mt-3 rounded-lg border p-3">
                  <p className="text-sm font-medium">Interview times offered</p>
                  {a.interview.confirmedSlot ? (
                    <p className="mt-1 text-xs text-[var(--success)]">Confirmed for {new Date(a.interview.confirmedSlot).toLocaleString('en-IN', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit', hour12: false })}</p>
                  ) : (
                    <div className="mt-2 space-y-1.5">
                      {a.interview.proposedSlots.map((s) => (
                        <button key={s} onClick={() => confirm.mutate(s)} className="hover:bg-accent w-full rounded-md border px-3 py-2 text-left text-sm transition-colors">
                          {new Date(s).toLocaleString('en-IN', { weekday: 'short', day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit', hour12: false })}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {a.offer && (
                <div className="border-primary/40 bg-primary/5 mt-3 rounded-lg border p-3">
                  <p className="text-sm font-medium">You have an offer</p>
                  <p className="text-muted-foreground mt-0.5 text-xs">{inr(a.offer.ctc)} per year · expires {fmtDate(a.offer.expiresAt)}</p>
                  {a.offer.accepted ? (
                    <Pill tone="success" className="mt-2">Accepted</Pill>
                  ) : (
                    <div className="mt-2.5 flex gap-2">
                      <Button size="sm" className="flex-1" onClick={() => acceptOffer.mutate()}>Review and accept</Button>
                      <Button size="sm" variant="outline">Decline</Button>
                    </div>
                  )}
                </div>
              )}
            </CardContent></Card>
          ))}
        </div>
      )}
      <DemoCredentials tone="tip" className="mt-4" rows={[{ label: 'Try', value: 'Confirm an interview slot' }, { label: 'Then', value: 'Review and accept the offer' }]} note="You never see an internal rejection reason — the app shows a client-appropriate stage only. An offer delivered over WhatsApp is also actionable here." />
    </AppScreen>
  )
}

function Stages({ current }: { current: string }) {
  const stages = ['applied', 'shortlisted', 'interviewing', 'offered', 'joined']
  const idx = stages.indexOf(current)
  if (current === 'rejected') return <p className="text-muted-foreground mt-3 text-xs">This application did not go forward.</p>
  return (
    <div className="mt-3 flex items-center gap-1">
      {stages.map((s, i) => (
        <div key={s} className="flex flex-1 flex-col items-center gap-1">
          <div className={`h-1 w-full rounded-full ${i <= idx ? 'bg-primary' : 'bg-muted'}`} />
          <span className={`text-[9px] ${i <= idx ? 'text-foreground' : 'text-muted-foreground'}`}>{titleCase(s)}</span>
        </div>
      ))}
    </div>
  )
}

export function AppCheckIn() {
  const qc = useQueryClient()
  const [offline, setOffline] = useState(false)
  const { data, isLoading } = useQuery({ queryKey: ['app.checkIns'], queryFn: appApi.checkIns })
  const checkIn = useMutation({ mutationFn: (id: string) => appApi.checkIn(id, offline), onSuccess: () => { qc.invalidateQueries({ queryKey: ['app.checkIns'] }); toast.success(offline ? 'Saved on this phone. It will sync with this exact time.' : 'Checked in.') } })
  const checkOut = useMutation({ mutationFn: (id: string) => appApi.checkOut(id, offline), onSuccess: () => { qc.invalidateQueries({ queryKey: ['app.checkIns'] }); toast.success('Checked out.') } })
  const sync = useMutation({ mutationFn: () => appApi.syncOffline(), onSuccess: () => { qc.invalidateQueries({ queryKey: ['app.checkIns'] }); toast.success('Synced. Original timestamps preserved, not the sync time.') } })

  const pending = data?.some((c) => c.pendingSync) ?? false

  return (
    <AppScreen title="Check in" subtitle="The only way attendance reaches Apollo" padded={false}>
      <OfflineBanner offline={pending} onSync={() => sync.mutate()} />
      <div className="space-y-4 px-4 py-4">
        <div className="flex items-center justify-between gap-3 rounded-lg border p-3">
          <div className="flex items-center gap-2">
            <WifiOff className="text-muted-foreground size-4" />
            <div>
              <p className="text-sm font-medium">Simulate no signal</p>
              <p className="text-muted-foreground text-xs">Check-ins queue on the phone</p>
            </div>
          </div>
          <Switch checked={offline} onCheckedChange={setOffline} />
        </div>

        {isLoading ? <Skeleton className="h-40" /> : (
          <div className="space-y-3">
            {data?.map((c) => (
              <Card key={c.id} className="py-0"><CardContent className="py-4">
                <p className="text-sm font-medium">{c.clientName}</p>
                <p className="text-muted-foreground text-xs">{c.location.split('—')[1]?.trim()} · {fmtDate(c.date)} · {c.startsAt}–{c.endsAt}</p>
                <div className="mt-3 grid grid-cols-2 gap-2">
                  <div className="rounded-lg border p-3 text-center">
                    <p className="text-muted-foreground text-xs">Arrived</p>
                    <p className="mt-0.5 text-lg font-semibold tabular-nums">{c.checkedInAt ?? '—'}</p>
                  </div>
                  <div className="rounded-lg border p-3 text-center">
                    <p className="text-muted-foreground text-xs">Finished</p>
                    <p className="mt-0.5 text-lg font-semibold tabular-nums">{c.checkedOutAt ?? '—'}</p>
                  </div>
                </div>
                {c.pendingSync && <Pill tone="warning" className="mt-2">Waiting to sync</Pill>}
                <div className="mt-3 flex gap-2">
                  <Button className="flex-1" size="lg" disabled={!!c.checkedInAt} onClick={() => checkIn.mutate(c.shiftId)}>
                    <LogIn className="size-4" /> I have arrived
                  </Button>
                  <Button className="flex-1" size="lg" variant="outline" disabled={!c.checkedInAt || !!c.checkedOutAt} onClick={() => checkOut.mutate(c.shiftId)}>
                    <LogOut className="size-4" /> Finished
                  </Button>
                </div>
                <p className="text-muted-foreground mt-2.5 flex items-center gap-1.5 text-[11px]">
                  <MapPin className="size-3" /> Your location is recorded with the check-in, but nothing is blocked on it.
                </p>
              </CardContent></Card>
            ))}
            {!data?.length && <EmptyRow text="No shifts to check in to. Accept one first." />}
          </div>
        )}

        <DemoCredentials tone="tip"
          rows={[{ label: 'Try', value: 'Turn on no signal, then check in' }, { label: 'Then', value: 'Sync now', hint: 'the original time is kept' }]}
          note="There is no alternative attendance route — no app means no attendance, no timesheet and no shift invoice. That is why offline tolerance is a hard requirement rather than a nicety."
        />
      </div>
    </AppScreen>
  )
}

export function AppAvailability() {
  const qc = useQueryClient()
  const nav = useNavigate()
  const { data: me } = useQuery({ queryKey: ['app.me'], queryFn: appApi.me })
  const isBaseB = me?.bases.includes('base_b')
  const [notice, setNotice] = useState('30')
  const [windows, setWindows] = useState<string[]>(['Nights'])
  const [radius, setRadius] = useState([15])

  const save = useMutation({
    mutationFn: () => appApi.setAvailability(isBaseB ? `${windows.join(', ')} · within ${radius[0]} km` : `${notice}-day notice period`),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['app.me'] }); toast.success('Thank you. Your availability is fresh again.'); nav('/app/home') },
  })

  return (
    <AppScreen title="Am I available" back="/app/home">
      <div className="space-y-5">
        <Card className="py-0"><CardContent className="py-4">
          <div className="flex items-center justify-between gap-3">
            <div>
              <p className="text-sm font-medium">Right now</p>
              <p className="text-muted-foreground text-xs">Last confirmed {me?.availabilityLastConfirmedAt ? relative(me.availabilityLastConfirmedAt) : 'never'}</p>
            </div>
            {me && <ConfidenceMeter value={me.availabilityConfidence} lastConfirmed={me.availabilityLastConfirmedAt} />}
          </div>
          <p className="text-muted-foreground mt-2 text-xs">{me?.availabilityPayload}</p>
        </CardContent></Card>

        {isBaseB ? (
          <>
            <div className="space-y-2">
              <Label>When can you work?</Label>
              <div className="grid grid-cols-3 gap-2">
                {['Mornings', 'Evenings', 'Nights'].map((w) => (
                  <button
                    key={w}
                    onClick={() => setWindows((p) => (p.includes(w) ? p.filter((x) => x !== w) : [...p, w]))}
                    className={`rounded-lg border py-3 text-sm transition-colors ${windows.includes(w) ? 'border-primary bg-accent font-medium' : ''}`}
                  >{w}</button>
                ))}
              </div>
            </div>
            <div className="space-y-2">
              <Label>How far will you travel? — {radius[0]} km</Label>
              <Slider value={radius} onValueChange={setRadius} max={40} step={1} />
              <p className="text-muted-foreground text-xs">Shifts outside this radius will not be shown to you.</p>
            </div>
          </>
        ) : (
          <div className="space-y-2">
            <Label>What notice period are you on?</Label>
            <div className="grid grid-cols-4 gap-2">
              {['15', '30', '60', '90'].map((n) => (
                <button key={n} onClick={() => setNotice(n)} className={`rounded-lg border py-3 text-sm transition-colors ${notice === n ? 'border-primary bg-accent font-medium' : ''}`}>{n}d</button>
              ))}
            </div>
          </div>
        )}

        <Button className="w-full" size="lg" onClick={() => save.mutate()} disabled={save.isPending}>Confirm my availability</Button>

        <DemoCredentials tone="tip"
          rows={isBaseB ? [{ label: 'Pick', value: 'Nights' }, { label: 'Radius', value: '15 km' }] : [{ label: 'Notice', value: '30d' }]}
          note="This is the same structured answer the WhatsApp template produces — and answering on both channels reconciles to one record rather than resetting twice. Confirming resets your freshness to full, which moves you up the ranked list recruiters see."
        />
      </div>
    </AppScreen>
  )
}

export function AppDocuments() {
  const qc = useQueryClient()
  const { data: me } = useQuery({ queryKey: ['app.me'], queryFn: appApi.me })
  const upload = useMutation({ mutationFn: (t: string) => appApi.uploadDocument(t), onSuccess: () => { qc.invalidateQueries({ queryKey: ['app.me'] }); toast.success('Uploaded. The verification team will review it.') } })
  const REQUIRED = ['Registration certificate', 'Aadhaar', 'PAN', 'Qualification certificate', 'Recent photograph']

  return (
    <AppScreen title="My documents" back="/app/profile" subtitle="What Apollo needs to verify you">
      <div className="space-y-2.5">
        {REQUIRED.map((t) => {
          const doc = me?.documents.find((d) => d.documentType === t)
          return (
            <Card key={t} className="py-0"><CardContent className="flex items-center gap-3 py-3.5">
              <FileText className="text-muted-foreground size-5 shrink-0" />
              <div className="min-w-0 flex-1">
                <p className="text-sm font-medium">{t}</p>
                {doc ? (
                  <p className="text-muted-foreground text-xs">{doc.fileName} · {fmtDate(doc.uploadedAt)}</p>
                ) : <p className="text-muted-foreground text-xs">Not uploaded yet</p>}
                {doc?.rejectionReason && <p className="text-destructive mt-0.5 text-xs">{doc.rejectionReason}</p>}
              </div>
              {doc ? <StatusBadge status={doc.reviewState} /> : (
                <Button size="sm" variant="outline" onClick={() => upload.mutate(t)}><Upload className="size-3.5" /> Upload</Button>
              )}
            </CardContent></Card>
          )
        })}
      </div>
      <DemoCredentials tone="tip"
        className="mt-4"
        rows={[{ label: 'Tap', value: 'Upload on any missing document' }]}
        note="A rejected document can be re-uploaded without restarting verification, and a poor-quality photo is caught before it reaches the review queue. The required set differs by candidate category."
      />
    </AppScreen>
  )
}

export function AppProfile() {
  const nav = useNavigate()
  const { data: me } = useQuery({ queryKey: ['app.me'], queryFn: appApi.me })
  const signOut = () => { setCandidateSession(null); nav('/app') }
  const items = [
    { label: 'My documents', to: '/app/documents', icon: FileText, hint: `${me?.documents.filter((d) => d.reviewState === 'accepted').length ?? 0} accepted` },
    { label: 'Availability', to: '/app/availability', icon: Sparkles, hint: me?.availabilityPayload },
    { label: 'Notifications', to: '/app/notifications', icon: Bell, hint: 'Channels you allow' },
    { label: 'Onboarding', to: '/app/onboarding', icon: ShieldCheck, hint: 'Statutory forms for shift work' },
    { label: 'Payslips', to: '/app/payslips', icon: Wallet, hint: 'Monthly, in-app and on WhatsApp' },
  ]
  return (
    <AppScreen title="Profile">
      <div className="space-y-5">
        <div className="flex items-center gap-3">
          <div className="bg-primary/10 text-primary flex size-14 items-center justify-center rounded-full text-lg font-semibold">
            {me?.fullName.split(' ').map((p) => p[0]).slice(0, 2).join('')}
          </div>
          <div className="min-w-0">
            <p className="font-semibold">{me?.fullName}</p>
            <p className="text-muted-foreground text-xs">{me?.reference} · {me?.city}</p>
            <div className="mt-1 flex flex-wrap gap-1.5">
              {me && <Pill tone="info">{CATEGORY_LABEL[me.category]}</Pill>}
              {me?.bases.map((b) => <Pill key={b} tone="muted">{b === 'base_a' ? 'Permanent' : 'Shift'}</Pill>)}
            </div>
          </div>
        </div>

        <Card className="py-0"><CardContent className="py-4">
          <p className="mb-2.5 text-sm font-semibold">Verification</p>
          <div className="space-y-2">
            {me?.credentials.map((c) => (
              <div key={c.id} className="flex items-center justify-between gap-2">
                <div className="min-w-0">
                  <p className="truncate text-sm">{c.credentialType}</p>
                  <p className="text-muted-foreground truncate text-xs">{c.issuer}</p>
                </div>
                <TrafficLight outcome={c.outcome} />
              </div>
            ))}
          </div>
        </CardContent></Card>

        <div className="space-y-2">
          {items.map((i) => (
            <Link key={i.to} to={i.to}>
              <Card className="py-0"><CardContent className="flex items-center gap-3 py-3.5">
                <i.icon className="text-muted-foreground size-4.5 shrink-0" />
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-medium">{i.label}</p>
                  {i.hint && <p className="text-muted-foreground truncate text-xs">{i.hint}</p>}
                </div>
                <ChevronRight className="text-muted-foreground size-4 shrink-0" />
              </CardContent></Card>
            </Link>
          ))}
        </div>

        <Button variant="outline" className="w-full" onClick={signOut}>Sign out</Button>
      </div>
    </AppScreen>
  )
}

export function AppNotifications() {
  const qc = useQueryClient()
  const { data: prefs } = useQuery({ queryKey: ['app.prefs'], queryFn: appApi.channelPrefs })
  const { data: msgs } = useQuery({ queryKey: ['app.messages'], queryFn: appApi.myMessages })
  const setPref = useMutation({ mutationFn: ({ c, v }: { c: string; v: boolean }) => appApi.setChannelPref(c, v), onSuccess: () => { qc.invalidateQueries({ queryKey: ['app.prefs'] }); toast.success('Saved. This is respected on the next selection, not the next cycle.') } })

  return (
    <AppScreen title="Notifications" back="/app/profile">
      <div className="space-y-5">
        <div>
          <p className="mb-2 text-sm font-semibold">How Apollo may contact you</p>
          <div className="space-y-2">
            {['whatsapp', 'sms', 'email', 'push'].map((c) => (
              <div key={c} className="flex items-center justify-between gap-3 rounded-lg border p-3">
                <span className="text-sm">{titleCase(c)}</span>
                <Switch checked={prefs?.[c] ?? true} onCheckedChange={(v) => setPref.mutate({ c, v })} />
              </div>
            ))}
          </div>
          <p className="text-muted-foreground mt-2 text-xs leading-relaxed">
            Turning everything off still leaves statutory and contractual messages — a payslip or a shift
            confirmation is not marketing, and the two are distinguished.
          </p>
        </div>
        <div>
          <p className="mb-2 text-sm font-semibold">What we have sent you</p>
          <div className="space-y-2">
            {msgs?.slice(0, 6).map((m) => (
              <Card key={m.id} className="py-0"><CardContent className="py-3">
                <div className="flex items-start justify-between gap-2">
                  <p className="text-sm leading-snug">{m.body}</p>
                  <StatusBadge status={m.status} />
                </div>
                <p className="text-muted-foreground mt-1 text-xs">{titleCase(m.channel)} · {relative(m.queuedAt)}</p>
              </CardContent></Card>
            ))}
          </div>
        </div>
        <DemoCredentials tone="tip" rows={[{ label: 'Try', value: 'Turn WhatsApp off' }]} note="This log matches exactly what the Ops delivery log shows — one record, two views." />
      </div>
    </AppScreen>
  )
}

export function AppOnboarding() {
  const [step, setStep] = useState(0)
  const STEPS = [
    { title: 'Bank details', hint: 'Where your pay goes', fields: ['Account number', 'IFSC code'] },
    { title: 'PF Form 11', hint: 'Provident fund declaration', fields: ['Previous UAN', 'Previous employer'] },
    { title: 'UAN transfer', hint: 'Move your existing PF account', fields: ['UAN'] },
    { title: 'Gratuity nomination', hint: 'Who to nominate', fields: ['Nominee name', 'Relationship'] },
  ]
  const s = STEPS[step]
  return (
    <AppScreen title="Onboarding" back="/app/profile" subtitle={`Step ${step + 1} of ${STEPS.length}`}>
      <Progress value={((step + 1) / STEPS.length) * 100} className="mb-5 h-1.5" />
      <div className="space-y-4">
        <div>
          <p className="text-base font-semibold">{s.title}</p>
          <p className="text-muted-foreground text-sm">{s.hint}</p>
        </div>
        {s.fields.map((f) => (
          <div key={f} className="space-y-1.5">
            <Label>{f}</Label>
            {f === 'Nominee name' ? <Input placeholder="Full name" /> : <Input placeholder={f} />}
          </div>
        ))}
        <div className="flex gap-2">
          {step > 0 && <Button variant="outline" className="flex-1" onClick={() => setStep((x) => x - 1)}>Back</Button>}
          <Button className="flex-1" onClick={() => step < STEPS.length - 1 ? setStep((x) => x + 1) : toast.success('Onboarding submitted for verification.')}>
            {step < STEPS.length - 1 ? 'Save and continue' : 'Submit'}
          </Button>
        </div>
        <DemoCredentials
          rows={[{ label: 'Account', value: '50100234567891' }, { label: 'IFSC', value: 'HDFC0001234' }, { label: 'UAN', value: '101234567890' }]}
          note="One task at a time, and your progress is saved so you can finish it across several sessions. A returned form comes back into this flow with the reason shown. Guided flows live in the app, never in WhatsApp."
        />
      </div>
    </AppScreen>
  )
}

export function AppPayslips() {
  const SLIPS = [
    { period: 'July 2026', gross: 38400, net: 34120, issued: true },
    { period: 'June 2026', gross: 41200, net: 36580, issued: true },
    { period: 'May 2026', gross: 36900, net: 32840, issued: true },
  ]
  return (
    <AppScreen title="Payslips" back="/app/profile" subtitle="In the app and over WhatsApp">
      <div className="space-y-2.5">
        {SLIPS.map((s) => (
          <Card key={s.period} className="py-0"><CardContent className="flex items-center gap-3 py-3.5">
            <Wallet className="text-muted-foreground size-5 shrink-0" />
            <div className="min-w-0 flex-1">
              <p className="text-sm font-medium">{s.period}</p>
              <p className="text-muted-foreground text-xs">Gross {inr(s.gross)} · Net {inr(s.net)}</p>
            </div>
            <Button size="sm" variant="outline">Open</Button>
          </CardContent></Card>
        ))}
      </div>
      <DemoCredentials tone="tip" className="mt-4" rows={[{ label: 'Tap', value: 'Open on any payslip' }]} note="Payslip delivery reuses the same messaging layer as everything else, not a separate sender. A query routes to finance without changing the payslip." />
    </AppScreen>
  )
}

void Dialog
void DialogContent
void DialogFooter
void DialogHeader
void DialogTitle
void DialogDescription
void Textarea
