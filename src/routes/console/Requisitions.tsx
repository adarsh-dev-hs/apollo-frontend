import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { Link } from 'react-router-dom'
import { api, lookup } from '@/mocks/api'
import { PageHeader } from '@/components/common/page'
import { DataTable, FilterBar, type Column } from '@/components/common/data-table'
import { StatusBadge, AgeIndicator, Pill } from '@/components/common/indicators'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { CATEGORY_LABEL, CHANNEL_LABEL, fmtDate } from '@/lib/format'
import type { Requisition } from '@/types'
import { Plus, Search } from 'lucide-react'

export default function Requisitions() {
  const [q, setQ] = useState('')
  const [channel, setChannel] = useState('all')
  const { data, isLoading, error, refetch } = useQuery({ queryKey: ['requisitions'], queryFn: api.requisitions })

  const rows = data
    ?.filter((r) => (channel === 'all' ? true : r.sourceChannel === channel))
    .filter((r) => (q ? `${r.reference} ${r.roleTitle} ${lookup.clientName(r.clientId)}`.toLowerCase().includes(q.toLowerCase()) : true))

  const activeFilters = (channel === 'all' ? 0 : 1) + (q ? 1 : 0)
  const clearFilters = () => { setChannel('all'); setQ('') }

  const columns: Column<Requisition>[] = [
    { key: 'ref', header: 'Reference', cell: (r) => <span className="font-mono text-xs">{r.reference}</span> },
    { key: 'role', header: 'Role', cell: (r) => <span className="font-medium">{r.roleTitle}</span> },
    { key: 'client', header: 'Client', cell: (r) => lookup.clientName(r.clientId) },
    { key: 'cat', header: 'Category', cell: (r) => <Pill tone="info">{CATEGORY_LABEL[r.category]}</Pill> },
    { key: 'line', header: 'Service line', cell: (r) => <span className="text-sm capitalize">{r.serviceLine}</span> },
    { key: 'src', header: 'Arrived by', cell: (r) => <span className="text-sm">{CHANNEL_LABEL[r.sourceChannel]}</span> },
    { key: 'created', header: 'Created', cell: (r) => <span className="text-sm">{fmtDate(r.createdAt)}</span> },
    { key: 'age', header: 'Aged', cell: (r) => <AgeIndicator days={r.daysAged} heldDays={r.heldDays} /> },
    { key: 'status', header: 'Status', cell: (r) => <StatusBadge status={r.status} /> },
  ]

  return (
    <>
      <PageHeader
        title="Requisitions"
        description="Every requisition, whatever channel it arrived on. The source channel is immutable after creation, so a disputed requirement can always be traced back to what the client actually sent."
        actions={<Button size="sm" asChild><Link to="/requisitions/new"><Plus className="size-4" /> New requisition</Link></Button>}
      />
      <FilterBar
        activeCount={activeFilters}
        onClear={clearFilters}
        resultCount={rows?.length}
        resultNoun="requisition"
      >
        <div className="relative">
          <Search className="text-muted-foreground absolute top-1/2 left-2.5 size-3.5 -translate-y-1/2" />
          <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Reference, role or client" className="h-9 w-60 pl-8" />
        </div>
        <Select value={channel} onValueChange={setChannel}>
          <SelectTrigger size="sm" className="w-[180px]"><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Any channel</SelectItem>
            {Object.entries(CHANNEL_LABEL).map(([k, v]) => <SelectItem key={k} value={k}>{v}</SelectItem>)}
          </SelectContent>
        </Select>
      </FilterBar>
      <DataTable
        rows={rows} columns={columns} loading={isLoading} error={error} onRetry={refetch}
        rowHref={(r) => `/requisitions/${r.id}`}
        emptyTitle="No requisitions match" emptyBody="Nothing matches the filters you have set. Clear them to see every requisition."
        emptyAction={activeFilters > 0 ? <Button size="sm" variant="outline" onClick={clearFilters}>Clear filters</Button> : undefined}
      />
    </>
  )
}
