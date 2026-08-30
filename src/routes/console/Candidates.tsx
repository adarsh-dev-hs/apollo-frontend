import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { api } from '@/mocks/api'
import { PageHeader, SpecNote } from '@/components/common/page'
import { DataTable, FilterBar, type Column } from '@/components/common/data-table'
import { StatusBadge, Pill, ConfidenceMeter, TrafficLight } from '@/components/common/indicators'
import { Input } from '@/components/ui/input'
import { Button } from '@/components/ui/button'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { CATEGORY_LABEL, fmtDate } from '@/lib/format'
import type { Candidate } from '@/types'
import { Search, Users } from 'lucide-react'

export default function Candidates() {
  const [q, setQ] = useState('')
  const [category, setCategory] = useState('all')
  const [base, setBase] = useState('all')
  const [state, setState] = useState('all')
  const [includeRetained, setIncludeRetained] = useState(false)

  const filters = {
    q: q || undefined,
    category: category === 'all' ? undefined : category,
    base: base === 'all' ? undefined : base,
    state: state === 'all' ? undefined : state,
    includeRetained,
  }
  const activeFilters = Object.values(filters).filter(Boolean).length
  const clearFilters = () => { setQ(''); setCategory('all'); setBase('all'); setState('all'); setIncludeRetained(false) }

  const { data, isLoading, error, refetch } = useQuery({ queryKey: ['candidates', filters], queryFn: () => api.candidates(filters) })

  const columns: Column<Candidate>[] = [
    {
      key: 'name', header: 'Candidate',
      cell: (c) => (
        <div className="min-w-[180px]">
          <p className="font-medium">{c.fullName}</p>
          <p className="text-muted-foreground font-mono text-xs">{c.reference} · {c.city}</p>
        </div>
      ),
    },
    { key: 'cat', header: 'Category', cell: (c) => <Pill tone="info">{CATEGORY_LABEL[c.category]}</Pill> },
    {
      key: 'base', header: 'Supply base',
      cell: (c) => (
        <div className="flex flex-wrap gap-1">
          {c.bases.map((b) => <Pill key={b} tone={b === 'base_b' ? 'neutral' : 'muted'}>{b === 'base_a' ? 'Base A' : 'Base B'}</Pill>)}
        </div>
      ),
    },
    { key: 'attrs', header: 'Attributes', cell: (c) => <span className="text-muted-foreground text-xs">{Object.values(c.attributes).join(' · ')}</span> },
    { key: 'exp', header: 'Exp', cell: (c) => <span className="text-sm tabular-nums">{c.experienceYears}y</span> },
    {
      key: 'cred', header: 'Credentials',
      cell: (c) => <TrafficLight outcome={c.credentials[0]?.outcome} label={c.credentials[0]?.outcome ? undefined : 'In progress'} />,
    },
    {
      key: 'avail', header: 'Availability',
      cell: (c) => <ConfidenceMeter value={c.availabilityConfidence} lastConfirmed={c.availabilityLastConfirmedAt} compact />,
    },
    { key: 'confirmed', header: 'Last confirmed', cell: (c) => <span className="text-muted-foreground text-xs">{c.availabilityLastConfirmedAt ? fmtDate(c.availabilityLastConfirmedAt) : 'Never'}</span> },
    { key: 'state', header: 'State', cell: (c) => <StatusBadge status={c.profileState} /> },
  ]

  return (
    <>
      <PageHeader
        title="Candidates"
        description="One record per person, spanning both supply bases against one shared credential object. Base B is a separate supply base, not a status flag on the permanent base."
      />
      <FilterBar
        activeCount={activeFilters}
        onClear={clearFilters}
        resultCount={data?.length}
        resultNoun="candidate"
      >
        <div className="relative">
          <Search className="text-muted-foreground absolute top-1/2 left-2.5 size-3.5 -translate-y-1/2" />
          <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Name, reference, city or specialty" className="h-9 w-72 pl-8" />
        </div>
        <Select value={category} onValueChange={setCategory}>
          <SelectTrigger size="sm" className="w-[150px]"><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Any category</SelectItem>
            <SelectItem value="nurse">Nurse</SelectItem>
            <SelectItem value="doctor">Doctor</SelectItem>
            <SelectItem value="allied_health">Allied health</SelectItem>
          </SelectContent>
        </Select>
        <Select value={base} onValueChange={setBase}>
          <SelectTrigger size="sm" className="w-[170px]"><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Either base</SelectItem>
            <SelectItem value="base_a">Base A · permanent</SelectItem>
            <SelectItem value="base_b">Base B · shift</SelectItem>
          </SelectContent>
        </Select>
        <Select value={state} onValueChange={setState}>
          <SelectTrigger size="sm" className="w-[200px]"><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Any verification state</SelectItem>
            {['registered', 'profile_complete', 'verification_pending', 'verified', 'partly_verified', 'failed'].map((s) => <SelectItem key={s} value={s}>{s.replace(/_/g, ' ')}</SelectItem>)}
          </SelectContent>
        </Select>
        <Button variant={includeRetained ? 'default' : 'outline'} size="sm" onClick={() => setIncludeRetained((v) => !v)}>
          <Users className="size-3.5" /> Include retained pool
        </Button>
      </FilterBar>
      <DataTable
        rows={data} columns={columns} loading={isLoading} error={error} onRetry={refetch}
        rowHref={(c) => `/candidates/${c.id}`}
        emptyTitle="No candidates match these filters"
        emptyBody="Nothing matches the filters you have set. Clear them, or switch the retained pool on to widen the search."
        emptyAction={activeFilters > 0 ? <Button size="sm" variant="outline" onClick={clearFilters}>Clear filters</Button> : undefined}
      />
      <SpecNote>
        Retained pool candidates — those whose verification came back red — are excluded by default and
        included on an explicit toggle. Candidate data is never deleted; a losing duplicate is merged with
        lineage to both source records.
      </SpecNote>
    </>
  )
}
