import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { api, actions, db, lookup } from '@/mocks/api'
import { PageHeader, StatCard, SpecNote, Section, KeyValue } from '@/components/common/page'
import { DataTable, FilterBar, type Column } from '@/components/common/data-table'
import { StatusBadge, Pill, TrafficLight } from '@/components/common/indicators'
import { DemoCredentials } from '@/components/common/DemoCredentials'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Switch } from '@/components/ui/switch'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Badge } from '@/components/ui/badge'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Slider } from '@/components/ui/slider'
import { toast } from 'sonner'
import { fmtDate, fmtDateTime, num, titleCase, ROLE_LABEL, CATEGORY_LABEL, CHANNEL_LABEL, inr } from '@/lib/format'
import type { JobRun, Registry, Template, User, OpenDecision } from '@/types'
import { RotateCw, Server, Database, Clock, CheckCircle2, AlertTriangle, Lock } from 'lucide-react'

export function AdminUsers() {
  const { data, isLoading, error, refetch } = useQuery({ queryKey: ['users'], queryFn: api.users })
  const columns: Column<User>[] = [
    { key: 'name', header: 'User', cell: (u) => (<div><p className="font-medium">{u.fullName}</p><p className="text-muted-foreground text-xs">{u.email}</p></div>) },
    { key: 'roles', header: 'Roles', cell: (u) => <div className="flex flex-wrap gap-1">{u.roles.map((r) => <Pill key={r} tone="info">{ROLE_LABEL[r]}</Pill>)}</div> },
    { key: 'site', header: 'Attribution', cell: (u) => u.isSiteResident ? <Pill tone="muted">Site-resident</Pill> : <span className="text-muted-foreground text-sm">Floating</span> },
    { key: 'login', header: 'Last sign-in', cell: (u) => <span className="text-sm">{fmtDateTime(u.lastLoginAt)}</span> },
    { key: 'status', header: 'Status', cell: (u) => <StatusBadge status={u.status} /> },
  ]
  return (
    <>
      <PageHeader title="Users" description="The Apollo internal user list. Nothing else creates it — and a requisition owner can only be chosen from active users here." actions={<Button size="sm">Add user</Button>} />
      <div className="mb-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard label="Active users" value={data?.filter((u) => u.status === 'active').length ?? '—'} />
        <StatCard label="Recruiters" value={data?.filter((u) => u.roles.includes('recruiter')).length ?? '—'} hint="15 of 22 sit inside hospitals" />
        <StatCard label="Site-resident" value={data?.filter((u) => u.isSiteResident).length ?? '—'} hint="Site attribution makes recruiters comparable in reporting" />
        <StatCard label="Deactivated" value={data?.filter((u) => u.status === 'deactivated').length ?? '—'} />
      </div>
      <DataTable rows={data} columns={columns} loading={isLoading} error={error} onRetry={refetch} emptyTitle="No users" emptyBody="Add the first Apollo user." />
      <SpecNote>A deactivated user cannot sign in but stays visible on the records they created. Bulk import reports row-level errors and still loads the valid rows.</SpecNote>
    </>
  )
}

export function AdminRoles() {
  const ROLES: Array<[string, string[]]> = [
    ['platform_admin', ['settings:*', 'user:*', 'channel:*', 'template:*', 'weights:*', 'adapter:*', 'read everywhere']],
    ['fulfilment_lead', ['requisition:*', 'allocation:*', 'shortlist:*', 'interview:*', 'trial:*', 'timesheet:*', 'candidate:read/write', 'report:read']],
    ['recruiter', ['requisition:read/write', 'allocation:read', 'candidate:search', 'shortlist:build', 'interview:*', 'selection:decide']],
    ['bd', ['client:*', 'contract:*', 'ratecard:*', 'link_recipient:*', 'requisition:create', 'report:read']],
    ['verification', ['candidate:*', 'credential:*', 'verification:*', 'document:review', 'requisition:read']],
    ['finance', ['invoice:*', 'receivable:*', 'billing_evidence:read', 'timesheet:read', 'contract:read', 'placement:read']],
    ['leadership', ['report:read across everything', 'no write']],
  ]
  return (
    <>
      <PageHeader
        title="Roles"
        description="Read-only. The permission set for each role is held in configuration, not edited on screen — so no module builds its own access rules."
        badge={<Pill tone="muted"><Lock className="size-3" /> Read-only</Pill>}
      />
      <div className="grid gap-4 md:grid-cols-2">
        {ROLES.map(([code, perms]) => (
          <Card key={code}>
            <CardHeader><CardTitle className="text-sm">{ROLE_LABEL[code as keyof typeof ROLE_LABEL]}</CardTitle></CardHeader>
            <CardContent>
              <div className="flex flex-wrap gap-1.5">
                {perms.map((p) => <code key={p} className="bg-muted rounded px-1.5 py-0.5 text-xs">{p}</code>)}
              </div>
            </CardContent>
          </Card>
        ))}
      </div>
      <SpecNote>
        Removing a permission takes effect on the user's next request, not their next login. A user with no role
        signs in and reaches nothing — a defined state, rather than an error on every page.
        Whether a site-resident recruiter sees only their own site's data is still an open decision; today every
        role sees the whole base, and closing that decision changes one resolver rather than twenty queries.
      </SpecNote>
    </>
  )
}

export function AdminSettings() {
  const LISTS = [
    ['Close reason', 5, 'Mandatory on close', '03-03'],
    ['Hold reason', 4, 'Optional on hold', '03-03'],
    ['Rejection reason', 6, 'Shared with the ranking feature schema', '03-07 / 03-08'],
    ['Required fields per category', 3, 'Defines what complete means', '03-02'],
    ['Contact schedule', 6, 'One per segment', '03-06'],
    ['Retention confirmation window', 1, 'Platform default plus per-client', '03-01'],
    ['Timesheet approval window', 1, 'Platform default plus per-client', '03-01'],
    ['Follow-up window', 1, 'Escalates, never deems', '03-02'],
    ['Market configuration', 4, 'Which registries are active', '02-13'],
  ]
  return (
    <>
      <PageHeader title="Settings and lists" description="One admin area for every configurable list and waiting period. There are at least nine — without a shared home they become nine separate screens." />
      <Tabs defaultValue="lists">
        <TabsList className="mb-4">
          <TabsTrigger value="lists">Configurable lists</TabsTrigger>
          <TabsTrigger value="reference">Reference data</TabsTrigger>
          <TabsTrigger value="windows">Waiting periods</TabsTrigger>
        </TabsList>
        <TabsContent value="lists">
          <Card><CardContent className="pt-6">
            <div className="space-y-2">
              {LISTS.map(([name, count, hint, owner]) => (
                <div key={name as string} className="flex flex-wrap items-center justify-between gap-3 rounded-md border p-3">
                  <div><p className="text-sm font-medium">{name}</p><p className="text-muted-foreground text-xs">{hint}</p></div>
                  <div className="flex items-center gap-3">
                    <Badge variant="secondary">{count} entries</Badge>
                    <code className="text-muted-foreground text-xs">edited in {owner}</code>
                    <Button size="sm" variant="outline">Edit</Button>
                  </div>
                </div>
              ))}
            </div>
            <SpecNote>A deactivated list entry stays readable on records that already used it, and changing a setting does not retrospectively alter records created under the old value.</SpecNote>
          </CardContent></Card>
        </TabsContent>
        <TabsContent value="reference">
          <Card><CardContent className="pt-6">
            <Section title="Candidate categories" description="Held as data, not code. Adding a fourth is a data change, not a build.">
              <div className="flex flex-wrap gap-2">
                {(['nurse', 'doctor', 'allied_health'] as const).map((c) => (
                  <div key={c} className="rounded-md border p-3">
                    <p className="text-sm font-medium">{CATEGORY_LABEL[c]}</p>
                    <p className="text-muted-foreground mt-1 text-xs">
                      {c === 'nurse' ? 'specialty · acuity' : c === 'doctor' ? 'specialty · case-mix · grade' : 'discipline · equipment · technique'}
                    </p>
                  </div>
                ))}
              </div>
            </Section>
            <Section title="Care settings" description="A dimension on the client, the site and the requisition.">
              <div className="flex flex-wrap gap-2">
                <div className="rounded-md border p-3"><p className="text-sm font-medium">Hospital</p><p className="text-muted-foreground mt-1 text-xs">Departments · preceptor · fixed site</p></div>
                <div className="rounded-md border p-3"><p className="text-sm font-medium">Home healthcare</p><p className="text-muted-foreground mt-1 text-xs">No department · no preceptor · workplace changes per shift</p></div>
              </div>
            </Section>
            <SpecNote>A core built to one category makes doctors a migration rather than a module — which is why category and care setting are reference data from day one, not a later refactor.</SpecNote>
          </CardContent></Card>
        </TabsContent>
        <TabsContent value="windows">
          <Card><CardContent className="pt-6">
            <div className="space-y-3">
              {[['Retention deemed-confirmation', 14], ['Timesheet deemed-approval', 14], ['Requisition follow-up escalation', 3], ['Staff session idle timeout', 30]].map(([label, v]) => (
                <div key={label as string} className="flex flex-wrap items-center justify-between gap-3 rounded-md border p-3.5">
                  <p className="text-sm font-medium">{label}</p>
                  <div className="flex items-center gap-2">
                    <Input type="number" defaultValue={v as number} className="w-20" />
                    <span className="text-muted-foreground text-sm">{label === 'Staff session idle timeout' ? 'minutes' : 'days'}</span>
                    <Pill tone="warning">Hiresense placeholder</Pill>
                  </div>
                </div>
              ))}
            </div>
            <DemoCredentials
              className="mt-4"
              rows={[{ label: 'Try', value: '7', hint: 'days — then watch a timesheet countdown change' }]}
              note="Apollo has not supplied the real default values for the two deemed windows. 14 days is held explicitly as a placeholder so an unconfigured client never stalls invoicing, and it is labelled as such rather than passing for a decision."
            />
          </CardContent></Card>
        </TabsContent>
      </Tabs>
    </>
  )
}

export function AdminChannels() {
  const CHANNELS: Array<[string, boolean, boolean, string]> = [
    ['email', true, true, 'One monitored mailbox with sender routing — or one address per client, still undecided'],
    ['spreadsheet', true, true, 'Per-client column mapping; the number of formats is unknown'],
    ['whatsapp_text', true, true, 'One registered number shared with cadence — not two'],
    ['whatsapp_voice', true, true, 'Transcribed to the same requisition schema as text'],
    ['hrms', true, false, 'Structured payloads that skip parsing; connector count unknown'],
    ['portal', false, false, 'Enumerated but not available until the client portal ships'],
  ]
  return (
    <>
      <PageHeader title="Channels" description="Six ingestion channels. The client portal is listed so it can be switched on later, but it cannot be enabled — that is enforced, not a convention." />
      <Card><CardContent className="pt-6">
        <div className="space-y-3">
          {CHANNELS.map(([code, available, enabled, note]) => (
            <div key={code} className="flex flex-wrap items-center gap-3 rounded-md border p-3.5">
              <div className="min-w-[190px] flex-1">
                <p className="text-sm font-medium">{CHANNEL_LABEL[code as keyof typeof CHANNEL_LABEL]}</p>
                <p className="text-muted-foreground text-xs">{note}</p>
              </div>
              {!available && <Pill tone="muted">Listed, not available</Pill>}
              <Switch checked={enabled} disabled={!available} />
            </div>
          ))}
        </div>
        <SpecNote>Disabling a channel stops new ingestion without deleting historical records. The WhatsApp configuration shows one registered number and warns if a second is attempted.</SpecNote>
      </CardContent></Card>
    </>
  )
}

export function AdminTemplates() {
  const { data, isLoading, error, refetch } = useQuery({ queryKey: ['templates'], queryFn: api.templates })
  const columns: Column<Template>[] = [
    { key: 'name', header: 'Template', cell: (t) => (<div className="min-w-[200px]"><p className="text-sm font-medium">{t.name}</p><code className="text-muted-foreground text-xs">{t.code}</code></div>) },
    { key: 'ch', header: 'Channel', cell: (t) => <Pill tone="muted">{titleCase(t.channel)}</Pill> },
    { key: 'purpose', header: 'Purpose', cell: (t) => <Pill tone={t.purpose === 'cadence' ? 'info' : 'neutral'}>{titleCase(t.purpose)}</Pill> },
    { key: 'body', header: 'Body', cell: (t) => <span className="text-muted-foreground line-clamp-1 max-w-sm text-xs">{t.body}</span> },
    {
      key: 'approval', header: 'Provider approval',
      cell: (t) => (
        <div className="flex flex-col gap-1">
          <StatusBadge status={t.approvalState} />
          {t.approvalState === 'submitted' && <span className="text-[var(--warning)] text-[11px]">Submitted {fmtDate(t.approvalSubmittedAt)} — weeks of lead time</span>}
        </div>
      ),
    },
  ]
  const pending = data?.filter((t) => t.approvalState === 'submitted').length ?? 0
  return (
    <>
      <PageHeader title="Message templates" description="One template per channel and purpose. WhatsApp templates need provider approval before they can be sent — a calendar dependency no team size removes." />
      <div className="mb-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard label="Approved" value={data?.filter((t) => t.approvalState === 'approved').length ?? '—'} tone="success" />
        <StatCard label="Awaiting provider approval" value={pending} tone={pending ? 'warning' : 'default'} hint="Gates cadence go-live" />
        <StatCard label="Not requiring approval" value={data?.filter((t) => t.approvalState === 'not_required').length ?? '—'} hint="SMS, email, push" />
        <StatCard label="Active" value={data?.filter((t) => t.isActive).length ?? '—'} />
      </div>
      <DataTable rows={data} columns={columns} loading={isLoading} error={error} onRetry={refetch} emptyTitle="No templates" emptyBody="Add one per channel and purpose." />
      <SpecNote>An unapproved WhatsApp template cannot be sent — enforced in the sender, not just here. A test send reaches a nominated internal recipient and never touches a candidate.</SpecNote>
    </>
  )
}

export function AdminRankingWeights() {
  const { data } = useQuery({ queryKey: ['weightSets'], queryFn: api.weightSets })
  const [selected, setSelected] = useState('wgt-nurse-base_b')
  const ws = data?.find((w) => w.id === selected)
  return (
    <>
      <PageHeader
        title="Ranking weights"
        description="One weight set per candidate category and supply base — six combinations at minimum. The relative weighting model is the largest unspecified design in Release 1, so this is built to the more configurable of the two possibilities."
      />
      <div className="grid gap-5 lg:grid-cols-[260px_1fr]">
        <Card><CardContent className="pt-6">
          <p className="mb-3 text-sm font-semibold">Weight sets</p>
          <div className="space-y-1.5">
            {data?.map((w) => (
              <button
                key={w.id}
                onClick={() => setSelected(w.id)}
                className={`w-full rounded-md border px-3 py-2 text-left text-sm transition-colors ${selected === w.id ? 'border-primary bg-accent' : 'hover:bg-accent/50'}`}
              >
                <p className="font-medium">{CATEGORY_LABEL[w.category]}</p>
                <p className="text-muted-foreground text-xs">{w.base === 'base_a' ? 'Base A · permanent' : 'Base B · shift'}</p>
              </button>
            ))}
          </div>
        </CardContent></Card>
        <Card>
          <CardHeader>
            <CardTitle className="text-sm">{ws && `${CATEGORY_LABEL[ws.category]} · ${ws.base === 'base_a' ? 'Base A' : 'Base B'}`}</CardTitle>
            <p className="text-muted-foreground text-xs">Effective from {fmtDate(ws?.effectiveFrom)} · v{ws?.version}</p>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {ws && Object.entries(ws.weights).map(([k, v]) => (
                <div key={k}>
                  <div className="mb-1.5 flex items-center justify-between">
                    <Label className="text-sm">{titleCase(k)}</Label>
                    <span className="text-sm tabular-nums">{(v * 100).toFixed(0)}%</span>
                  </div>
                  <Slider defaultValue={[v * 100]} max={100} step={1} />
                </div>
              ))}
            </div>
            <div className="mt-6 border-t pt-5">
              <p className="mb-3 text-sm font-semibold">Eligibility rules</p>
              <div className="space-y-2">
                {ws && Object.entries(ws.eligibility).map(([k, v]) => (
                  <div key={k} className="flex items-center justify-between gap-3 rounded-md border p-2.5">
                    <span className="text-sm">{titleCase(k)}</span>
                    <Select defaultValue={v}>
                      <SelectTrigger size="sm" className="w-[150px]"><SelectValue /></SelectTrigger>
                      <SelectContent>
                        <SelectItem value="reduce">Reduce the score</SelectItem>
                        <SelectItem value="exclude">Exclude entirely</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                ))}
              </div>
            </div>
            <SpecNote>
              Whether an expired credential, a pending verification or stale availability excludes a candidate or
              only reduces their score is an open decision — modelled as a rule so either answer is configuration.
              The difference changes what a recruiter sees and what can be defended to a client.
              Only inputs valid for the category are shown, and changing a weight set does not alter shortlists
              already submitted.
            </SpecNote>
          </CardContent>
        </Card>
      </div>
    </>
  )
}

export function AdminRegistries() {
  const qc = useQueryClient()
  const { data, isLoading, error, refetch } = useQuery({ queryKey: ['registries'], queryFn: api.registries })
  const setMode = useMutation({
    mutationFn: ({ code, mode }: { code: string; mode: 'api' | 'manual' | 'disabled' }) => actions.setRegistryMode(code, mode),
    onSuccess: (r) => { qc.invalidateQueries({ queryKey: ['registries'] }); toast.success(`${r.name} set to ${r.mode}${r.mode === 'disabled' ? ' — checks route to the manual fallback rather than failing' : ''}`) },
  })
  const columns: Column<Registry & { id: string }>[] = [
    { key: 'name', header: 'Registry', cell: (r) => (<div className="min-w-[220px]"><p className="text-sm font-medium">{r.name}</p><code className="text-muted-foreground text-xs">{r.code}</code></div>) },
    { key: 'iface', header: 'Interface', cell: (r) => <Pill tone="info">{titleCase(r.interfaceType)}</Pill> },
    { key: 'cats', header: 'Categories', cell: (r) => <span className="text-muted-foreground text-xs">{r.categories.map((c) => CATEGORY_LABEL[c]).join(', ')}</span> },
    { key: 'cost', header: 'Per check', cell: (r) => <span className="tabular-nums">{r.costPerCheck ? inr(r.costPerCheck) : '—'}</span> },
    { key: 'sla', header: 'SLA', cell: (r) => <span className="text-sm tabular-nums">{r.slaHours}h</span> },
    { key: 'err', header: 'Error rate', cell: (r) => r.errorRate > 0.05 ? <Pill tone="warning">{(r.errorRate * 100).toFixed(0)}%</Pill> : <span className="text-muted-foreground text-sm">{(r.errorRate * 100).toFixed(0)}%</span> },
    { key: 'last', header: 'Last success', cell: (r) => <span className="text-muted-foreground text-xs">{fmtDateTime(r.lastSuccessAt)}</span> },
    {
      key: 'mode', header: 'Mode',
      cell: (r) => (
        <Select value={r.mode} onValueChange={(v) => setMode.mutate({ code: r.code, mode: v as 'api' | 'manual' | 'disabled' })}>
          <SelectTrigger size="sm" className="w-[120px]"><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="api">API</SelectItem>
            <SelectItem value="manual">Manual</SelectItem>
            <SelectItem value="disabled">Disabled</SelectItem>
          </SelectContent>
        </Select>
      ),
    },
  ]
  return (
    <>
      <PageHeader title="Registries" description="Three interfaces — identity, certification, qualification — that any country's registries fit behind. Several Indian councils have no API at all and resolve to document plus a person, behind the same interface." />
      <div className="mb-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard label="API-backed" value={data?.filter((r) => r.mode === 'api').length ?? '—'} tone="success" />
        <StatCard label="Manual fallback" value={data?.filter((r) => r.mode === 'manual').length ?? '—'} tone="warning" hint="Same response schema, different implementation" />
        <StatCard label="Disabled" value={data?.filter((r) => r.mode === 'disabled').length ?? '—'} hint="Routes to manual rather than failing" />
        <StatCard label="Markets live" value="1" hint="India only — the interface must take US, Germany and Ireland later" />
      </div>
      <DataTable rows={data?.map((r) => ({ ...r, id: r.code }))} columns={columns} loading={isLoading} error={error} onRetry={refetch} emptyTitle="No registries configured" emptyBody="Add the India adapter set." />
      <SpecNote>
        Adding a new market registers adapters as configuration rather than a code change. Credentials are held as
        a secrets-manager reference and never rendered. Which aggregator — IDfy or AuthBridge — has not been chosen,
        and selecting late means rework in this layer.
      </SpecNote>
    </>
  )
}

export function AdminLinkTypes() {
  const { data } = useQuery({ queryKey: ['links', {}], queryFn: () => api.links({}) })
  void data
  return (
    <>
      <PageHeader title="Link types" description="One mechanism, five configured instances. Only the day-90 type may carry the billing-trigger flag — and the flag is not editable on the day-30 and day-60 types." />
      <Card><CardContent className="pt-6">
        <div className="space-y-3">
          {db.linkTypes.map((lt) => (
            <div key={lt.code} className="flex flex-wrap items-center gap-4 rounded-md border p-3.5">
              <div className="min-w-[190px] flex-1">
                <p className="text-sm font-medium">{lt.name}</p>
                <p className="text-muted-foreground text-xs">Consumed by {lt.consumer}</p>
              </div>
              <div className="text-sm">
                <p className="text-muted-foreground text-xs">Valid for</p>
                <p className="tabular-nums">{lt.validityHours / 24} days</p>
              </div>
              <div className="text-sm">
                <p className="text-muted-foreground text-xs">Deemed on expiry</p>
                <p>{lt.supportsDeemed ? 'Yes' : 'No'}</p>
              </div>
              <div className="flex items-center gap-2">
                <div className="text-right">
                  <p className="text-muted-foreground text-xs">Billing trigger</p>
                  {!lt.canBeBillingTrigger && <p className="text-muted-foreground text-[11px]">not permitted</p>}
                </div>
                <Switch checked={lt.isBillingTrigger} disabled={!lt.canBeBillingTrigger} />
              </div>
            </div>
          ))}
        </div>
        <SpecNote>
          Day 30 and day 60 capture signal and must not create a second trigger path — the switch is disabled
          because the constraint lives in the data model, not in this screen. A new link type is added as
          configuration, not as a new build.
        </SpecNote>
      </CardContent></Card>
    </>
  )
}

export function AdminJobs() {
  const qc = useQueryClient()
  const { data, isLoading, error, refetch } = useQuery({ queryKey: ['jobRuns'], queryFn: api.jobRuns })
  const requeue = useMutation({ mutationFn: (id: string) => actions.requeueJob(id), onSuccess: () => { qc.invalidateQueries({ queryKey: ['jobRuns'] }); toast.success('Re-queued.') } })

  const SCHEDULES = [
    ['events.publish-outbox', 'every minute', 'Reporting correctness depends on it'],
    ['messaging.retry-and-receipts', 'every minute', 'Reconciles late delivery receipts'],
    ['demand.followup-escalation', 'hourly', 'Escalates to the owner — never deems a value'],
    ['links.expire-and-deem', 'hourly', 'A stalled run silently stops invoicing, so it pages'],
    ['engagement.decay', 'daily', 'Six per-segment decay schedules'],
    ['engagement.cadence-run', 'daily', 'Selects on confidence, applies opt-outs at selection'],
    ['placement.trial-events', 'daily', 'Generates day 0/7/30/60/90 from the joining date'],
    ['billing.trigger-sweep', 'daily', 'Raises invoices for confirmed triggers'],
    ['reporting.refresh-marts', 'daily', 'Materialised from the event spine'],
  ]

  const columns: Column<JobRun>[] = [
    { key: 'q', header: 'Queue', cell: (j) => <code className="text-xs">{j.queue}</code> },
    { key: 'class', header: 'Class', cell: (j) => <Pill tone="muted">{titleCase(j.jobClass)}</Pill> },
    { key: 'att', header: 'Attempt', cell: (j) => <span className="text-sm tabular-nums">{j.attempt} / {j.maxAttempts}</span> },
    { key: 'rows', header: 'Rows', cell: (j) => <span className="text-muted-foreground tabular-nums">{j.rowsAffected ?? '—'}</span> },
    { key: 'when', header: 'Enqueued', cell: (j) => <span className="text-sm">{fmtDateTime(j.enqueuedAt)}</span> },
    { key: 'status', header: 'Status', cell: (j) => (<div className="flex flex-col gap-1"><StatusBadge status={j.status} />{j.error && <span className="text-destructive text-[11px]">{j.error}</span>}</div>) },
    { key: 'act', header: '', cell: (j) => j.status === 'dead_letter' ? <Button size="sm" variant="outline" onClick={() => requeue.mutate(j.id)}><RotateCw className="size-3.5" /> Re-queue</Button> : null },
  ]

  return (
    <>
      <PageHeader title="Jobs and schedules" description="Queues, retries, dead letters and the fourteen scheduled jobs. Dead letters are visible and re-queueable by an operator, rather than disappearing." />
      <div className="mb-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard label="Completed" value={data?.filter((j) => j.status === 'completed').length ?? '—'} tone="success" />
        <StatCard label="Running" value={data?.filter((j) => j.status === 'running').length ?? '—'} />
        <StatCard label="Failed" value={data?.filter((j) => j.status === 'failed').length ?? '—'} tone="warning" />
        <StatCard label="Dead letters" value={data?.filter((j) => j.status === 'dead_letter').length ?? '—'} tone="danger" hint="Visible and re-queueable" />
      </div>
      <Tabs defaultValue="runs">
        <TabsList className="mb-4"><TabsTrigger value="runs">Runs</TabsTrigger><TabsTrigger value="schedules">Schedules</TabsTrigger></TabsList>
        <TabsContent value="runs">
          <DataTable rows={data} columns={columns} loading={isLoading} error={error} onRetry={refetch} emptyTitle="No job runs" emptyBody="Jobs appear here as they execute." dense />
        </TabsContent>
        <TabsContent value="schedules">
          <Card><CardContent className="pt-6">
            <div className="space-y-2">
              {SCHEDULES.map(([code, cron, why]) => (
                <div key={code} className="flex flex-wrap items-center gap-3 rounded-md border p-3">
                  <Clock className="text-muted-foreground size-4 shrink-0" />
                  <div className="min-w-[220px] flex-1"><code className="text-xs">{code}</code><p className="text-muted-foreground text-xs">{why}</p></div>
                  <Pill tone="muted">{cron}</Pill>
                  <Switch defaultChecked />
                </div>
              ))}
            </div>
            <SpecNote>A schedule that does not fire raises an alert rather than being noticed by its absence — a stalled deemed-window job silently stops invoicing.</SpecNote>
          </CardContent></Card>
        </TabsContent>
      </Tabs>
    </>
  )
}

export function AdminOpenDecisions() {
  const { data, isLoading, error, refetch } = useQuery({ queryKey: ['openDecisions'], queryFn: api.openDecisions })
  const columns: Column<OpenDecision & { id: string }>[] = [
    { key: 'ref', header: 'Ref', cell: (d) => <code className="text-xs font-medium">{d.ref}</code> },
    { key: 'q', header: 'Question', cell: (d) => <span className="text-sm">{d.question}</span> },
    { key: 'owner', header: 'Owner', cell: (d) => <span className="text-sm">{d.owner}</span> },
    { key: 'blocks', header: 'Blocks', cell: (d) => <code className="text-muted-foreground text-xs">{d.blocks}</code> },
    { key: 'assumption', header: 'Working assumption', cell: (d) => <span className="text-muted-foreground max-w-md text-xs">{d.assumption}</span> },
    { key: 'blocker', header: '', cell: (d) => d.isEstimateBlocker ? <Pill tone="danger">Estimate blocker</Pill> : null },
  ]
  return (
    <>
      <PageHeader title="Open decisions" description="The unresolved decisions this prototype is built around. Every one has a working assumption carried consistently, rather than a gap filled with a guess." />
      <div className="mb-5 grid gap-3 sm:grid-cols-3">
        <StatCard label="Open decisions" value={data?.length ?? '—'} icon={AlertTriangle} />
        <StatCard label="Estimate blockers" value={data?.filter((d) => d.isEstimateBlocker).length ?? '—'} tone="danger" hint="Must close before a fixed price is committed" />
        <StatCard label="With an assumption in force" value={data?.length ?? '—'} tone="success" hint="Nothing is left as a gap" />
      </div>
      <DataTable rows={data?.map((d) => ({ ...d, id: d.ref }))} columns={columns} loading={isLoading} error={error} onRetry={refetch} emptyTitle="Nothing open" emptyBody="Every decision has closed." />
      <SpecNote>
        This screen exists because the specification treats an unresolved decision as a first-class object with an
        owner and a consequence, rather than a footnote. The full register lives in the engineering documentation.
      </SpecNote>
    </>
  )
}

export function AdminSystem() {
  const ENVS = [['prod', 'a4f19c2', 'healthy'], ['uat', 'a4f19c2', 'healthy'], ['qa', '7b31de0', 'healthy'], ['dev', '9cc02f1', 'healthy']]
  return (
    <>
      <PageHeader title="System health" description="Version per environment, queue depth, dead letters and the last backup — so an administrator can answer “is it running, and when was it last backed up” without an AWS login." />
      <div className="mb-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard label="API p95 latency" value="184 ms" icon={Server} tone="success" />
        <StatCard label="Queue depth" value="12" icon={Database} hint="Oldest job 40 s" />
        <StatCard label="Dead letters" value="2" tone="danger" />
        <StatCard label="Outbox lag" value="8 s" tone="success" hint="Reporting correctness depends on it" />
      </div>
      <div className="grid gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader><CardTitle className="text-sm">Environments</CardTitle></CardHeader>
          <CardContent>
            <div className="space-y-2">
              {ENVS.map(([env, sha, status]) => (
                <div key={env} className="flex items-center justify-between gap-3 rounded-md border p-3">
                  <div className="flex items-center gap-3">
                    <Pill tone={env === 'prod' ? 'info' : 'muted'}>{env}</Pill>
                    <code className="text-xs">{sha}</code>
                  </div>
                  <div className="flex items-center gap-2">
                    <CheckCircle2 className="size-3.5 text-[var(--success)]" />
                    <span className="text-sm">{status}</span>
                  </div>
                </div>
              ))}
            </div>
            <SpecNote>One artefact is promoted through all four environments — the git SHA is the release identity. Non-production carries anonymised data only.</SpecNote>
          </CardContent>
        </Card>
        <Card>
          <CardHeader><CardTitle className="text-sm">Backup and recovery</CardTitle></CardHeader>
          <CardContent>
            <KeyValue columns={1} items={[
              { label: 'Last snapshot', value: `${fmtDateTime(new Date(Date.now() - 3600000).toISOString())} · ap-south-1` },
              { label: 'Point-in-time recovery', value: 'Enabled · 35-day retention (assumption — no target agreed)' },
              { label: 'Last restore rehearsal', value: `${fmtDate(new Date(Date.now() - 12 * 86400000).toISOString())} · evidenced` },
              { label: 'RPO / RTO', value: <Pill tone="warning">Not stated anywhere — 15 min / 4 h assumed</Pill> },
              { label: 'Residency', value: 'ap-south-1 only, snapshots included' },
            ]} />
            <SpecNote>Without agreed recovery targets a restore rehearsal has no pass condition, so the rehearsal runs against an assumption that is labelled as one.</SpecNote>
          </CardContent>
        </Card>
      </div>
    </>
  )
}

void num
void lookup
void DemoCredentials
void TrafficLight
void FilterBar
