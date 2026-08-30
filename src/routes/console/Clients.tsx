import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { Link, useParams } from 'react-router-dom'
import { api, lookup, db } from '@/mocks/api'
import { PageHeader, StatCard, SpecNote, KeyValue } from '@/components/common/page'
import { DataTable, FilterBar, type Column } from '@/components/common/data-table'
import { StatusBadge, Pill, FlagChip } from '@/components/common/indicators'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Skeleton } from '@/components/ui/skeleton'
import { Badge } from '@/components/ui/badge'
import { fmtDate, inr, inrCompact, titleCase, CATEGORY_LABEL } from '@/lib/format'
import type { Client, Contract } from '@/types'
import { Search, Plus, Building2, Link2 } from 'lucide-react'

export function Clients() {
  const [q, setQ] = useState('')
  const { data, isLoading, error, refetch } = useQuery({ queryKey: ['clients'], queryFn: api.clients })
  const { data: reqs } = useQuery({ queryKey: ['requisitions'], queryFn: api.requisitions })
  const rows = data?.filter((c) => (q ? `${c.tradingName} ${c.legalName}`.toLowerCase().includes(q.toLowerCase()) : true))

  const columns: Column<Client>[] = [
    { key: 'name', header: 'Client', cell: (c) => (<div className="min-w-[190px]"><p className="font-medium">{c.tradingName}</p><p className="text-muted-foreground text-xs">{c.legalName}</p></div>) },
    { key: 'setting', header: 'Care setting', cell: (c) => <Pill tone={c.careSetting === 'home_healthcare' ? 'warning' : 'info'}>{titleCase(c.careSetting)}</Pill> },
    { key: 'lines', header: 'Service lines', cell: (c) => <div className="flex gap-1">{c.serviceLines.map((l) => <Pill key={l} tone="muted">{titleCase(l)}</Pill>)}</div> },
    { key: 'reqs', header: 'Live requisitions', cell: (c) => <span className="tabular-nums">{reqs?.filter((r) => r.clientId === c.id && !['closed', 'filled'].includes(r.status)).length ?? 0}</span> },
    {
      key: 'contract', header: 'Contract ends',
      cell: (c) => {
        const ct = db.contracts.find((x) => x.clientId === c.id)
        if (!ct) return <span className="text-muted-foreground text-sm">—</span>
        const days = Math.round((new Date(ct.endsOn).getTime() - Date.now()) / 86400000)
        return days < 0 ? <FlagChip>Expired</FlagChip> : days < 60 ? <Pill tone="warning">{fmtDate(ct.endsOn)} · {days}d</Pill> : <span className="text-sm">{fmtDate(ct.endsOn)}</span>
      },
    },
    { key: 'status', header: 'Status', cell: (c) => <StatusBadge status={c.status} /> },
  ]

  return (
    <>
      <PageHeader
        title="Clients"
        description="Status and contract end date visible without drilling in. The sender list held here is what every inbound message is resolved against."
        actions={<Button size="sm"><Plus className="size-4" /> New client</Button>}
      />
      <div className="mb-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard label="Active clients" value={data?.filter((c) => c.status === 'active').length ?? '—'} icon={Building2} />
        <StatCard label="Hospital" value={data?.filter((c) => c.careSetting === 'hospital').length ?? '—'} />
        <StatCard label="Home healthcare" value={data?.filter((c) => c.careSetting === 'home_healthcare').length ?? '—'} hint="No departments, no preceptor, changing workplace" />
        <StatCard label="Contracts inside renewal window" value={db.contracts.filter((c) => { const d = (new Date(c.endsOn).getTime() - Date.now()) / 86400000; return d > 0 && d < 60 }).length} tone="warning" />
      </div>
      <FilterBar>
        <div className="relative">
          <Search className="text-muted-foreground absolute top-1/2 left-2.5 size-3.5 -translate-y-1/2" />
          <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Client name" className="h-9 w-56 pl-8" />
        </div>
      </FilterBar>
      <DataTable rows={rows} columns={columns} loading={isLoading} error={error} onRetry={refetch} rowHref={(c) => `/clients/${c.id}`} emptyTitle="No clients match" emptyBody="Clear the search to see everyone." />
    </>
  )
}

export function ClientDetail() {
  const { id = '' } = useParams()
  const { data: c, isLoading } = useQuery({ queryKey: ['client', id], queryFn: () => api.client(id) })
  if (isLoading) return <Skeleton className="h-64" />
  if (!c) return <p className="text-muted-foreground">Client not found.</p>

  const locs = db.locations.filter((l) => l.clientId === id)
  const contacts = db.clientContacts.filter((x) => x.clientId === id)
  const senders = db.senderIdentities.filter((s) => s.clientId === id)
  const rates = db.rateCardLines.filter((r) => r.clientId === id)
  const contract = db.contracts.find((x) => x.clientId === id)
  const win = db.windowConfigs.find((w) => w.clientId === id)

  return (
    <>
      <PageHeader
        breadcrumb={[{ label: 'Clients', to: '/clients' }, { label: c.tradingName }]}
        title={c.tradingName}
        badge={<><StatusBadge status={c.status} /><Pill tone={c.careSetting === 'home_healthcare' ? 'warning' : 'info'}>{titleCase(c.careSetting)}</Pill></>}
        description={`${c.legalName} · GST ${c.gstNumber}`}
      />
      <Tabs defaultValue="overview">
        <TabsList className="mb-4 flex-wrap">
          <TabsTrigger value="overview">Overview</TabsTrigger>
          <TabsTrigger value="sites">Sites & departments</TabsTrigger>
          <TabsTrigger value="contacts">Contacts & link recipients</TabsTrigger>
          <TabsTrigger value="senders">Sender identities</TabsTrigger>
          <TabsTrigger value="rates">Rate card</TabsTrigger>
          <TabsTrigger value="windows">Waiting periods</TabsTrigger>
        </TabsList>

        <TabsContent value="overview">
          <Card><CardContent className="pt-6">
            <KeyValue items={[
              { label: 'Legal name', value: c.legalName },
              { label: 'GST number', value: c.gstNumber },
              { label: 'Billing address', value: c.billingAddress },
              { label: 'Care setting', value: titleCase(c.careSetting) },
              { label: 'Service lines', value: c.serviceLines.map(titleCase).join(', ') },
              { label: 'Client owner', value: lookup.userName(c.ownerUserId) },
              { label: 'Contract', value: contract ? <Link to={`/contracts/${contract.id}`} className="text-primary hover:underline">{contract.reference} · v{contract.currentVersion}</Link> : '—' },
              { label: 'Onboarded', value: fmtDate(c.createdAt) },
            ]} />
            <SpecNote>A client cannot be created without the fields the invoice requires — GST and a billing address. Deactivating a client does not orphan open requisitions; it blocks new ones.</SpecNote>
          </CardContent></Card>
        </TabsContent>

        <TabsContent value="sites">
          <Card><CardContent className="pt-6">
            <div className="space-y-3">
              {locs.map((l) => {
                const deps = db.departments.filter((d) => d.locationId === l.id)
                return (
                  <div key={l.id} className="rounded-md border p-3.5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <p className="text-sm font-medium">{l.name}</p>
                        <p className="text-muted-foreground text-xs">{l.city}, {l.state}</p>
                      </div>
                      <Pill tone="muted">{titleCase(l.careSetting)}</Pill>
                    </div>
                    {deps.length ? (
                      <div className="mt-2.5 flex flex-wrap gap-1.5">{deps.map((d) => <Pill key={d.id} tone="neutral">{d.name}</Pill>)}</div>
                    ) : (
                      <p className="text-muted-foreground mt-2.5 text-xs">No departments — a home healthcare site has none, and the requisition form makes the field optional accordingly.</p>
                    )}
                  </div>
                )
              })}
            </div>
          </CardContent></Card>
        </TabsContent>

        <TabsContent value="contacts">
          <Card><CardContent className="pt-6">
            <div className="space-y-3">
              {contacts.map((ct) => (
                <div key={ct.id} className="flex flex-wrap items-center gap-3 rounded-md border p-3.5">
                  <div className="min-w-[180px] flex-1">
                    <p className="text-sm font-medium">{ct.fullName}</p>
                    <p className="text-muted-foreground text-xs">{ct.roleTitle} · {ct.email} · {ct.whatsapp}</p>
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {ct.linkTypes.map((lt) => (
                      <Pill key={lt} tone={lt === 'day_90_retention' ? 'info' : 'muted'}>
                        <Link2 className="size-3" /> {lt.replace(/_/g, ' ')}
                      </Pill>
                    ))}
                  </div>
                </div>
              ))}
            </div>
            <SpecNote>
              Contacts are maintained without any account provisioning — there is no client login until the portal.
              Whether recipients are held per client, per location, per requisition or per placement is still open,
              so all four scopes exist in the model and the decision is a data change rather than a migration.
            </SpecNote>
          </CardContent></Card>
        </TabsContent>

        <TabsContent value="senders">
          <Card><CardContent className="pt-6">
            <div className="space-y-2">
              {senders.map((s) => (
                <div key={s.id} className="flex items-center justify-between gap-3 rounded-md border p-3">
                  <div className="flex items-center gap-3">
                    <Pill tone="muted">{titleCase(s.identityType)}</Pill>
                    <span className="font-mono text-sm">{s.identityValue}</span>
                  </div>
                  <StatusBadge status={s.isActive ? 'active' : 'deactivated'} />
                </div>
              ))}
            </div>
            <SpecNote>
              Every inbound message is resolved against this list. An identity maps to exactly one client, and one
              already claimed by another client is blocked at entry rather than producing a multi-match at ingestion.
            </SpecNote>
          </CardContent></Card>
        </TabsContent>

        <TabsContent value="rates">
          <Card><CardContent className="pt-6">
            <table className="w-full text-sm">
              <thead className="text-muted-foreground border-b text-left text-xs">
                <tr><th className="py-2">Role</th><th>Category</th><th>Agreed</th><th>Baseline</th><th>Unit</th><th className="text-right">Effective from</th></tr>
              </thead>
              <tbody>
                {rates.map((r) => (
                  <tr key={r.id} className="border-b last:border-0">
                    <td className="py-2">{r.roleCode}</td>
                    <td><Pill tone="info">{CATEGORY_LABEL[r.category]}</Pill></td>
                    <td className="tabular-nums">{inr(r.agreedRate)}</td>
                    <td className="text-muted-foreground tabular-nums">{inr(r.baselineRate)}</td>
                    <td className="text-muted-foreground text-xs">{r.rateUnit.replace(/_/g, ' ')}</td>
                    <td className="text-right text-xs">{fmtDate(r.effectiveFrom)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            <SpecNote>
              A baseline is recorded alongside every agreed rate so rate variance is reportable. The permanent
              placement fee is a rate card attribute, never hardcoded. Old versions are never deleted — an old
              requisition must still price against the rate that applied when it was raised.
            </SpecNote>
          </CardContent></Card>
        </TabsContent>

        <TabsContent value="windows">
          <Card><CardContent className="pt-6">
            <div className="space-y-3">
              {[
                ['Retention deemed-confirmation', win?.retentionConfirmationDays, 'Drives the permanent billing trigger at day 90'],
                ['Timesheet deemed-approval', win?.timesheetApprovalDays, 'Drives shift invoicing when the client does not respond'],
                ['Requisition follow-up', win?.requisitionFollowupDays, 'Escalates an incomplete requisition to its owner — never deems a value'],
              ].map(([label, value, hint]) => (
                <div key={label as string} className="flex flex-wrap items-center justify-between gap-3 rounded-md border p-3.5">
                  <div>
                    <p className="text-sm font-medium">{label}</p>
                    <p className="text-muted-foreground text-xs">{hint}</p>
                  </div>
                  <div className="text-right">
                    <p className="text-lg font-semibold tabular-nums">{(value as number) ?? 14} days</p>
                    <Pill tone={value ? 'success' : 'warning'}>{value ? 'Client configured' : 'Platform default'}</Pill>
                  </div>
                </div>
              ))}
            </div>
            <SpecNote>
              A client onboarded without a configured window falls back to the platform default, so invoicing never
              stalls. Apollo has not yet supplied the real default values — 14 days is a placeholder held explicitly
              rather than a decision.
            </SpecNote>
          </CardContent></Card>
        </TabsContent>
      </Tabs>
    </>
  )
}

export function Contracts() {
  const { data, isLoading, error, refetch } = useQuery({ queryKey: ['contracts'], queryFn: api.contracts })
  const columns: Column<Contract>[] = [
    { key: 'ref', header: 'Contract', cell: (c) => (<div><p className="font-mono text-xs">{c.reference}</p><p className="text-muted-foreground text-xs">v{c.currentVersion}</p></div>) },
    { key: 'client', header: 'Client', cell: (c) => lookup.clientName(c.clientId) },
    { key: 'lines', header: 'Service lines', cell: (c) => <div className="flex gap-1">{c.serviceLines.map((l) => <Pill key={l} tone="muted">{titleCase(l)}</Pill>)}</div> },
    { key: 'value', header: 'Value', cell: (c) => <span className="tabular-nums">{inrCompact(c.value)}</span> },
    { key: 'fee', header: 'Placement fee', cell: (c) => <span className="tabular-nums">{c.permanentFeePct}%</span> },
    { key: 'guar', header: 'Guarantee', cell: (c) => <span className="text-sm tabular-nums">{c.guaranteePeriodDays}d</span> },
    {
      key: 'ends', header: 'Ends',
      cell: (c) => {
        const days = Math.round((new Date(c.endsOn).getTime() - Date.now()) / 86400000)
        return days < 0 ? <FlagChip>Expired {fmtDate(c.endsOn)}</FlagChip> : days < 60 ? <Pill tone="warning">{fmtDate(c.endsOn)} · {days}d</Pill> : <span className="text-sm">{fmtDate(c.endsOn)}</span>
      },
    },
    { key: 'status', header: 'Status', cell: (c) => <StatusBadge status={c.status} /> },
  ]
  return (
    <>
      <PageHeader
        title="Contracts"
        description="The terms the billing engine reads at the moment it decides to raise an invoice. Without them, permanent billing does not run at all — there is no fallback."
      />
      <DataTable rows={data} columns={columns} loading={isLoading} error={error} onRetry={refetch} rowHref={(c) => `/contracts/${c.id}`} emptyTitle="No contracts" emptyBody="Contracts are recorded here, not drafted." />
      <SpecNote>A contract inside its renewal window is visible without opening the record. An expired contract blocks new requisitions for that client but not open ones.</SpecNote>
    </>
  )
}

export function ContractDetail() {
  const { id = '' } = useParams()
  const { data: c, isLoading } = useQuery({ queryKey: ['contract', id], queryFn: () => api.contract(id) })
  if (isLoading) return <Skeleton className="h-64" />
  if (!c) return <p className="text-muted-foreground">Contract not found.</p>
  return (
    <>
      <PageHeader
        breadcrumb={[{ label: 'Contracts', to: '/contracts' }, { label: c.reference }]}
        title={`${lookup.clientName(c.clientId)} — ${c.reference}`}
        badge={<><StatusBadge status={c.status} /><Badge variant="outline">v{c.currentVersion}</Badge></>}
      />
      <div className="grid gap-5 lg:grid-cols-[1fr_360px]">
        <Card>
          <CardHeader><CardTitle className="text-sm">Terms in force</CardTitle></CardHeader>
          <CardContent>
            <KeyValue items={[
              { label: 'Service lines', value: c.serviceLines.map(titleCase).join(', ') },
              { label: 'Starts', value: fmtDate(c.startsOn) },
              { label: 'Ends', value: fmtDate(c.endsOn) },
              { label: 'Value', value: inr(c.value) },
              { label: 'Placement fee', value: `${c.permanentFeePct}% of CTC` },
              { label: 'Guarantee period', value: `${c.guaranteePeriodDays} days` },
              { label: 'Payment terms', value: `${c.paymentTermsDays} days` },
              { label: 'Signed document', value: c.signedDocument ?? '—' },
            ]} />
            <SpecNote>
              The guarantee period is captured from day one. If it turns out to run past day 90, credit and debit
              notes move out of Phase 7 into the earlier billing work — that is a scope change, not a number,
              and it is the single open decision most likely to move the plan.
            </SpecNote>
          </CardContent>
        </Card>
        <Card>
          <CardHeader><CardTitle className="text-sm">Versions</CardTitle></CardHeader>
          <CardContent>
            <ol className="space-y-3">
              {c.versions.map((v) => (
                <li key={v.version} className="rounded-md border p-3">
                  <div className="flex items-center justify-between gap-2">
                    <Badge variant={v.version === c.currentVersion ? 'default' : 'outline'}>v{v.version}</Badge>
                    <span className="text-muted-foreground text-xs">{fmtDate(v.effectiveFrom)}</span>
                  </div>
                  <dl className="mt-2 space-y-1 text-xs">
                    <div className="flex justify-between"><dt className="text-muted-foreground">Fee</dt><dd className={v.changedTerms.includes('permanentFeePct') ? 'font-semibold text-[var(--warning)]' : ''}>{v.permanentFeePct}%</dd></div>
                    <div className="flex justify-between"><dt className="text-muted-foreground">Value</dt><dd className={v.changedTerms.includes('value') ? 'font-semibold text-[var(--warning)]' : ''}>{inrCompact(v.value)}</dd></div>
                    <div className="flex justify-between"><dt className="text-muted-foreground">Guarantee</dt><dd>{v.guaranteePeriodDays}d</dd></div>
                  </dl>
                  <p className="text-muted-foreground mt-2 text-[11px]">{v.changedBy} · {fmtDate(v.changedAt)}</p>
                </li>
              ))}
            </ol>
            <SpecNote>An invoice fired against a day-90 record reads the version in force at day 90, not today's. Changed commercial terms are highlighted.</SpecNote>
          </CardContent>
        </Card>
      </div>
    </>
  )
}
