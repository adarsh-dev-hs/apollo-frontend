import { Link } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import { api } from '@/mocks/api'
import { PageHeader, StatCard, Section } from '@/components/common/page'
import { Pill } from '@/components/common/indicators'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { DemoCredentials } from '@/components/common/DemoCredentials'
import { DEMO_LOGINS, APP_DEMO, PORTAL_DEMO } from '@/mocks/api'
import { Smartphone, Link2, Building2, LayoutDashboard, ArrowRight, Sparkles } from 'lucide-react'

const JOURNEYS = [
  {
    title: 'A requirement arrives and becomes a requisition',
    steps: [
      ['Inbound', '/inbound', 'See the same requirement arriving by email, WhatsApp text, spreadsheet and voice note'],
      ['Unmatched senders', '/inbound/unmatched', 'Link an unknown sender to a client — the next message resolves on its own'],
      ['Manual entry', '/inbound/manual-entry', 'Convert a payload the parser could not read, without re-keying anything'],
      ['Fulfilment board', '/board', 'Watch it appear, aged and unallocated'],
    ],
  },
  {
    title: 'Fill it, and prove the client agreed',
    steps: [
      ['A requisition', '/requisitions/req-004', 'Hold it — the aging clock stops. Release it — it resumes, not from zero'],
      ['Ranking', '/requisitions/req-004', 'Open the Ranking tab, read "why this rank", then override with a reason'],
      ['Shortlist', '/requisitions/req-004', 'Send it to the client — a tokenised link is issued'],
      ['Client link', '/l', 'Open the link and answer as the hospital would'],
    ],
  },
  {
    title: 'The day-90 chain, end to end',
    steps: [
      ['Trial dashboard', '/trial', 'See which placements are approaching day 90, and which have no link recipient'],
      ['Day-90 link', '/l', 'Answer “yes, still with us” as the hospital contact'],
      ['Billing evidence', '/billing/evidence', 'The trigger record appears — who confirmed, when, against which terms'],
      ['Raise the invoice', '/billing/evidence', 'Then try raising it twice; the second is refused'],
    ],
  },
  {
    title: 'The contractual chain',
    steps: [
      ['Candidate app', '/app/shifts', 'Accept a shift — try two on the same day and the clash is blocked'],
      ['Check in', '/app/check-in', 'Turn on “no signal”, check in, then sync — the original time is kept'],
      ['Attendance', '/attendance', 'Resolve an exception with a reason'],
      ['Timesheet', '/timesheets', 'Send for approval, then approve it from the client link'],
    ],
  },
]

export default function Showcase() {
  const { data } = useQuery({ queryKey: ['summary'], queryFn: api.summary })
  return (
    <>
      <PageHeader
        title="Prototype guide"
        badge={<Pill tone="info"><Sparkles className="size-3" /> Mock data</Pill>}
        description="Every screen in the six-month plan, clickable, with no backend behind it. Interactions mutate an in-memory store, so what you change persists for the session and shows up everywhere else it should."
      />

      <div className="mb-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard label="Open requisitions" value={data?.openRequisitions ?? '—'} />
        <StatCard label="Candidates" value="48" />
        <StatCard label="Clients" value="8" />
        <StatCard label="Surfaces" value="4" hint="Console · app · links · portal" />
      </div>

      <Section title="The four surfaces">
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {[
            { icon: LayoutDashboard, title: 'Ops console', body: 'Where Apollo works. Demand, candidates, matching, selection, placement, billing, reporting and admin.', to: '/board', cta: 'You are here' },
            { icon: Smartphone, title: 'Candidate app', body: 'React Native in production; here at phone dimensions. Open /app on a real phone and the frame drops away.', to: '/app', cta: 'Open the app' },
            { icon: Link2, title: 'Client link pages', body: 'The entire client relationship in Release 1 — no login, one record, one action.', to: '/l', cta: 'Open a link' },
            { icon: Building2, title: 'Client portal', body: 'Phase 6. The first client login the platform has ever had.', to: '/portal', cta: 'Open the portal' },
          ].map((s) => (
            <Card key={s.title} className="flex flex-col">
              <CardHeader>
                <s.icon className="text-primary size-5" />
                <CardTitle className="mt-2 text-sm">{s.title}</CardTitle>
              </CardHeader>
              <CardContent className="flex flex-1 flex-col">
                <p className="text-muted-foreground flex-1 text-xs leading-relaxed">{s.body}</p>
                <Button variant="outline" size="sm" className="mt-3" asChild><Link to={s.to}>{s.cta} <ArrowRight className="size-3.5" /></Link></Button>
              </CardContent>
            </Card>
          ))}
        </div>
      </Section>

      <Section title="Four journeys worth clicking through" description="Each one crosses surfaces, because the interesting behaviour is where they meet.">
        <div className="grid gap-4 lg:grid-cols-2">
          {JOURNEYS.map((j) => (
            <Card key={j.title}>
              <CardHeader><CardTitle className="text-sm">{j.title}</CardTitle></CardHeader>
              <CardContent>
                <ol className="space-y-2.5">
                  {j.steps.map(([label, to, body], i) => (
                    <li key={i} className="flex gap-3">
                      <span className="bg-secondary text-secondary-foreground flex size-5 shrink-0 items-center justify-center rounded-full text-[10px] font-semibold">{i + 1}</span>
                      <div className="min-w-0">
                        <Link to={to} className="text-primary text-sm font-medium hover:underline">{label}</Link>
                        <p className="text-muted-foreground text-xs leading-relaxed">{body}</p>
                      </div>
                    </li>
                  ))}
                </ol>
              </CardContent>
            </Card>
          ))}
        </div>
      </Section>

      <Section title="Credentials for every surface">
        <div className="grid gap-4 lg:grid-cols-3">
          <DemoCredentials
            tone="key" title="Ops console"
            rows={DEMO_LOGINS.slice(0, 4).map((d) => ({ label: d.label, value: d.email }))}
            note="Password for every account is demo1234. Once you are in, you do not need to sign out to see another role — switch from the avatar menu, top right."
          />
          <DemoCredentials
            tone="key" title="Candidate app"
            rows={[{ label: 'Mobile', value: APP_DEMO.phone }, { label: 'Code', value: APP_DEMO.otp }]}
            note="Phone and one-time code. Candidate identity is entirely separate from Apollo staff identity."
          />
          <DemoCredentials
            tone="key" title="Client portal"
            rows={[{ label: 'Email', value: PORTAL_DEMO.email }, { label: 'Password', value: PORTAL_DEMO.password }]}
            note="Client links need no credentials at all — that is the point of them."
          />
        </div>
      </Section>

      <Section title="What is real and what is not">
        <div className="grid gap-4 md:grid-cols-2">
          <Card><CardContent className="pt-6">
            <p className="mb-2 text-sm font-semibold">Real in this prototype</p>
            <ul className="text-muted-foreground space-y-1.5 text-sm">
              {[
                'Every screen, state and empty state in the plan',
                'Mutations that persist for the session and cross surfaces',
                'Business rules — mandatory reasons, blocked clashes, refused duplicates',
                'Loading, error, empty, no-permission and partial-failure states',
                'Role-based navigation and permissions',
              ].map((x) => <li key={x} className="flex gap-2"><span className="bg-[var(--success)] mt-1.5 size-1.5 shrink-0 rounded-full" />{x}</li>)}
            </ul>
          </CardContent></Card>
          <Card><CardContent className="pt-6">
            <p className="mb-2 text-sm font-semibold">Not real yet</p>
            <ul className="text-muted-foreground space-y-1.5 text-sm">
              {[
                'No backend — every response comes from an in-memory store with simulated latency',
                'Refreshing the page resets the data to its seed',
                'No real messages, calls, documents or payments leave the browser',
                'Charts use representative figures, not computed history',
                'The API shapes match the documented contract, so swapping in fetch() is the integration',
              ].map((x) => <li key={x} className="flex gap-2"><span className="bg-muted-foreground mt-1.5 size-1.5 shrink-0 rounded-full" />{x}</li>)}
            </ul>
          </CardContent></Card>
        </div>
      </Section>
    </>
  )
}
