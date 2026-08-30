import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { Link } from 'react-router-dom'
import { api, lookup, db } from '@/mocks/api'
import { PageHeader, StatCard, SpecNote } from '@/components/common/page'
import { DataTable, FilterBar, type Column } from '@/components/common/data-table'
import { StatusBadge, Pill, PendencyChip, TrafficLight } from '@/components/common/indicators'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Progress } from '@/components/ui/progress'
import { CATEGORY_LABEL, relative } from '@/lib/format'
import type { VerificationCase } from '@/types'
import { ShieldCheck, ArrowUpDown } from 'lucide-react'

export default function Verification() {
  const [checkType, setCheckType] = useState('all')
  const [category, setCategory] = useState('all')
  const [pendency, setPendency] = useState('all')
  const [byDemand, setByDemand] = useState(false)
  const filters = {
    checkType: checkType === 'all' ? undefined : checkType,
    category: category === 'all' ? undefined : category,
    pendency: pendency === 'all' ? undefined : pendency,
  }
  const { data, isLoading, error, refetch } = useQuery({ queryKey: ['verificationQueue', filters], queryFn: () => api.verificationQueue(filters) })

  const rows = byDemand
    ? [...(data ?? [])].sort((a, b) => {
        const demand = (cid: string) => db.requisitions.filter((r) => r.category === lookup.candidate(cid)?.category && r.status === 'in_fulfilment').length
        return demand(b.candidateId) - demand(a.candidateId)
      })
    : data

  const causes = { candidate: 0, registry: 0, reviewer: 0 }
  data?.forEach((v) => { if (v.pendencyCause) causes[v.pendencyCause] += 1 })

  const columns: Column<VerificationCase>[] = [
    {
      key: 'cand', header: 'Candidate',
      cell: (v) => {
        const c = lookup.candidate(v.candidateId)!
        return (
          <div className="min-w-[170px]">
            <Link to={`/candidates/${c.id}`} className="font-medium hover:underline" onClick={(e) => e.stopPropagation()}>{c.fullName}</Link>
            <p className="text-muted-foreground text-xs">{CATEGORY_LABEL[c.category]} · {c.city}</p>
          </div>
        )
      },
    },
    { key: 'check', header: 'Outstanding check', cell: (v) => <span className="text-sm font-medium">{v.checkType}</span> },
    { key: 'pend', header: 'Waiting on', cell: (v) => <PendencyChip cause={v.pendencyCause} since={v.pendencySince} /> },
    { key: 'age', header: 'Age', cell: (v) => <span className="text-muted-foreground text-sm">{relative(v.openedAt)}</span> },
    { key: 'out', header: 'Outcome', cell: (v) => <TrafficLight outcome={v.outcome} /> },
    { key: 'state', header: 'State', cell: (v) => <StatusBadge status={v.state} /> },
    {
      key: 'go', header: '',
      cell: (v) => <Button variant="ghost" size="sm" asChild><Link to={`/candidates/${v.candidateId}`}>Open</Link></Button>,
    },
  ]

  return (
    <>
      <PageHeader
        title="Verification queue"
        description="Every candidate with checks outstanding, with each check named rather than rolled into one status. Pendency is attributable to a cause, so a stalled registry is distinguishable from an unstarted check."
        actions={<Button variant="outline" size="sm" asChild><Link to="/verification/pendency">Pendency view</Link></Button>}
      />

      <div className="mb-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard label="Checks outstanding" value={data?.length ?? '—'} icon={ShieldCheck} />
        <StatCard label="Awaiting the candidate" value={causes.candidate} tone="warning" hint="Document not yet uploaded" />
        <StatCard label="Awaiting a registry" value={causes.registry} tone="warning" hint="A spike here means a registry outage" />
        <StatCard label="Awaiting a reviewer" value={causes.reviewer} hint="Manual verification behind the same interface" />
      </div>

      <FilterBar>
        <Select value={checkType} onValueChange={setCheckType}>
          <SelectTrigger size="sm" className="w-[200px]"><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Any check type</SelectItem>
            {['Council registration', 'Aadhaar identity', 'PAN', 'EPFO history', 'Qualification', 'Court records'].map((c) => <SelectItem key={c} value={c}>{c}</SelectItem>)}
          </SelectContent>
        </Select>
        <Select value={category} onValueChange={setCategory}>
          <SelectTrigger size="sm" className="w-[150px]"><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Any category</SelectItem>
            <SelectItem value="nurse">Nurse</SelectItem>
            <SelectItem value="doctor">Doctor</SelectItem>
            <SelectItem value="allied_health">Allied health</SelectItem>
          </SelectContent>
        </Select>
        <Select value={pendency} onValueChange={setPendency}>
          <SelectTrigger size="sm" className="w-[200px]"><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Any pendency cause</SelectItem>
            <SelectItem value="candidate">Awaiting candidate</SelectItem>
            <SelectItem value="registry">Awaiting registry</SelectItem>
            <SelectItem value="reviewer">Awaiting reviewer</SelectItem>
          </SelectContent>
        </Select>
        <Button variant={byDemand ? 'default' : 'outline'} size="sm" onClick={() => setByDemand((v) => !v)}>
          <ArrowUpDown className="size-3.5" /> Order by live requisition demand
        </Button>
      </FilterBar>

      <DataTable
        rows={rows} columns={columns} loading={isLoading} error={error} onRetry={refetch}
        emptyTitle="Nothing outstanding" emptyBody="Every check has resolved. New candidates will appear here as they register."
      />
      <SpecNote>
        Ordering by live requisition demand makes verification follow fulfilment need rather than arrival order —
        candidates blocked from ranking by pendency are the ones the board is waiting on.
      </SpecNote>
    </>
  )
}

export function VerificationPendency() {
  const { data, isLoading } = useQuery({ queryKey: ['verificationQueue', {}], queryFn: () => api.verificationQueue({}) })
  const groups: Record<string, VerificationCase[]> = { candidate: [], registry: [], reviewer: [] }
  data?.forEach((v) => { if (v.pendencyCause) groups[v.pendencyCause].push(v) })
  const total = data?.length ?? 1

  const meta = {
    candidate: { title: 'Waiting on the candidate', body: 'A document has not been uploaded, or a rejected one has not been replaced. Escalation routes back to the candidate.' },
    registry: { title: 'Waiting on a registry', body: 'The council or aggregator has not answered. A spike here is a registry outage, not a backlog — which is exactly why the cause is recorded.' },
    reviewer: { title: 'Waiting on a reviewer', body: 'Registries with no API resolve to document plus a person, behind the same interface. This is verification-team capacity.' },
  }

  return (
    <>
      <PageHeader
        title="Pendency"
        description="The queue grouped by what it is actually waiting on. Pendency is never shown as a single backlog number, because the three causes need three different responses."
      />
      {isLoading ? <p className="text-muted-foreground text-sm">Loading…</p> : (
        <div className="grid gap-4 lg:grid-cols-3">
          {(['candidate', 'registry', 'reviewer'] as const).map((k) => (
            <Card key={k}>
              <CardHeader>
                <CardTitle className="text-sm">{meta[k].title}</CardTitle>
                <div className="mt-2 flex items-baseline gap-2">
                  <span className="text-2xl font-semibold tabular-nums">{groups[k].length}</span>
                  <span className="text-muted-foreground text-xs">of {total} outstanding</span>
                </div>
                <Progress value={(groups[k].length / total) * 100} className="mt-2 h-1.5" />
              </CardHeader>
              <CardContent>
                <p className="text-muted-foreground mb-3 text-xs leading-relaxed">{meta[k].body}</p>
                <ul className="space-y-2">
                  {groups[k].slice(0, 6).map((v) => (
                    <li key={v.id} className="flex items-center justify-between gap-2 text-sm">
                      <Link to={`/candidates/${v.candidateId}`} className="truncate hover:underline">{lookup.candidateName(v.candidateId)}</Link>
                      <Pill tone="muted">{v.pendencySince ? `${Math.round((Date.now() - new Date(v.pendencySince).getTime()) / 86400000)}d` : '—'}</Pill>
                    </li>
                  ))}
                </ul>
                {groups[k].length > 6 && <p className="text-muted-foreground mt-2 text-xs">+{groups[k].length - 6} more</p>}
              </CardContent>
            </Card>
          ))}
        </div>
      )}
      <SpecNote>Escalation routes to the responsible party — candidate, verifier or platform administrator — rather than to one shared inbox.</SpecNote>
    </>
  )
}
