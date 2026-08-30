import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { Link } from 'react-router-dom'
import { api, lookup } from '@/mocks/api'
import { PageHeader, StatCard, SpecNote } from '@/components/common/page'
import { DataTable, FilterBar, type Column } from '@/components/common/data-table'
import { StatusBadge, AgeIndicator, Pill } from '@/components/common/indicators'
import { CardsSkeleton } from '@/components/common/states'
import { GettingStarted } from '@/components/common/getting-started'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Avatar, AvatarFallback } from '@/components/ui/avatar'
import { CATEGORY_LABEL, initials } from '@/lib/format'
import type { Requisition } from '@/types'
import { Plus, AlertTriangle, UserX, Search, Download } from 'lucide-react'

export default function Board() {
  const [status, setStatus] = useState('all')
  const [clientId, setClientId] = useState('all')
  const [category, setCategory] = useState('all')
  const [unallocated, setUnallocated] = useState(false)
  const [q, setQ] = useState('')

  const filters = {
    status: status === 'all' ? undefined : status,
    clientId: clientId === 'all' ? undefined : clientId,
    category: category === 'all' ? undefined : category,
    unallocated: unallocated || undefined,
    q: q || undefined,
  }

  const activeFilters = Object.values(filters).filter(Boolean).length
  const clearFilters = () => { setStatus('all'); setClientId('all'); setCategory('all'); setUnallocated(false); setQ('') }

  const { data, isLoading, error, refetch } = useQuery({ queryKey: ['board', filters], queryFn: () => api.board(filters) })
  const { data: summary } = useQuery({ queryKey: ['summary'], queryFn: api.summary })
  const { data: clients } = useQuery({ queryKey: ['clients'], queryFn: api.clients })

  const columns: Column<Requisition>[] = [
    {
      key: 'ref', header: 'Requisition',
      cell: (r) => (
        <div className="min-w-[190px]">
          <p className="font-medium">{r.roleTitle}</p>
          <p className="text-muted-foreground font-mono text-xs">{r.reference}</p>
        </div>
      ),
    },
    {
      key: 'client', header: 'Client · site',
      cell: (r) => (
        <div className="min-w-[170px]">
          <p className="text-sm">{lookup.clientName(r.clientId)}</p>
          <p className="text-muted-foreground text-xs">{lookup.location(r.locationId)?.name.split('—')[1]?.trim()}</p>
        </div>
      ),
    },
    {
      key: 'cat', header: 'Category',
      cell: (r) => (
        <div className="flex flex-col gap-1">
          <Pill tone="info">{CATEGORY_LABEL[r.category]}</Pill>
          <span className="text-muted-foreground text-[11px]">{r.serviceLine === 'permanent' ? 'Permanent' : 'Contractual'}</span>
        </div>
      ),
    },
    {
      key: 'pos', header: 'Positions',
      cell: (r) => (
        <div className="tabular-nums">
          <span className="font-medium">{r.positionsRequested - r.positionsFilled}</span>
          <span className="text-muted-foreground text-xs"> open of {r.positionsRequested}</span>
        </div>
      ),
    },
    { key: 'age', header: 'Days open', cell: (r) => <AgeIndicator days={r.daysAged} heldDays={r.heldDays} /> },
    { key: 'status', header: 'Status', cell: (r) => <StatusBadge status={r.status} /> },
    {
      key: 'owner', header: 'Owner',
      cell: (r) => (r.ownerId ? <span className="text-sm">{lookup.userName(r.ownerId)}</span> : <Pill tone="warning">No owner</Pill>),
    },
    {
      key: 'alloc', header: 'Recruiters',
      cell: (r) =>
        r.allocatedRecruiterIds.length ? (
          <div className="flex -space-x-1.5">
            {r.allocatedRecruiterIds.map((id) => (
              <Avatar key={id} className="ring-background size-6 ring-2" title={lookup.userName(id)}>
                <AvatarFallback className="bg-secondary text-[10px]">{initials(lookup.userName(id))}</AvatarFallback>
              </Avatar>
            ))}
          </div>
        ) : (
          <span className="text-muted-foreground inline-flex items-center gap-1 text-xs"><UserX className="size-3.5" /> None</span>
        ),
    },
    {
      key: 'flags', header: '',
      cell: (r) => (
        <div className="flex items-center gap-1.5">
          {!r.rateMatched && (
            <span title="No matching rate card line — flagged, not blocked">
              <AlertTriangle className="size-4 text-[var(--warning)]" />
            </span>
          )}
          {r.status === 'awaiting_client' && <Pill tone="warning">Chasing</Pill>}
        </div>
      ),
    },
  ]

  return (
    <>
      <PageHeader
        title="Fulfilment board"
        description="Live demand, aging and fill in one view. Aging counts from the moment a requisition first reached complete, and excludes held days."
        actions={
          <>
            <Button variant="outline" size="sm"><Download className="size-3.5" /> Export</Button>
            <Button size="sm" asChild><Link to="/requisitions/new"><Plus className="size-4" /> New requisition</Link></Button>
          </>
        }
      />

      <GettingStarted />

      {summary ? (
        <div className="mb-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <StatCard label="Open requisitions" value={summary.openRequisitions} hint="Excludes filled and closed" />
          <StatCard label="Positions open" value={summary.positionsOpen} hint="Across every live requisition" />
          <StatCard label="No recruiter allocated" value={summary.unallocated} tone={summary.unallocated > 0 ? 'warning' : 'default'} hint="Decided on the morning call, recorded here" />
          <StatCard label="Inbound to triage" value={summary.inboundToTriage} tone={summary.inboundToTriage > 0 ? 'warning' : 'default'} hint="Unmatched senders and unparseable payloads" to="/inbound" />
        </div>
      ) : (
        <div className="mb-5"><CardsSkeleton /></div>
      )}

      <FilterBar
        activeCount={activeFilters}
        onClear={clearFilters}
        resultCount={data?.length}
        resultNoun="requisition"
      >
        <div className="relative">
          <Search className="text-muted-foreground absolute top-1/2 left-2.5 size-3.5 -translate-y-1/2" />
          <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Reference, role or client" className="h-9 w-56 pl-8" />
        </div>
        <Select value={status} onValueChange={setStatus}>
          <SelectTrigger size="sm" className="w-[160px]"><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Any status</SelectItem>
            {['incomplete', 'awaiting_client', 'open', 'in_fulfilment', 'on_hold', 'partially_filled', 'filled'].map((s) => (
              <SelectItem key={s} value={s}>{s.replace(/_/g, ' ')}</SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Select value={clientId} onValueChange={setClientId}>
          <SelectTrigger size="sm" className="w-[190px]"><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Any client</SelectItem>
            {clients?.map((c) => <SelectItem key={c.id} value={c.id}>{c.tradingName}</SelectItem>)}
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
        <Button variant={unallocated ? 'default' : 'outline'} size="sm" onClick={() => setUnallocated((v) => !v)}>
          <UserX className="size-3.5" /> No recruiter allocated
        </Button>
      </FilterBar>

      <DataTable
        rows={data}
        columns={columns}
        loading={isLoading}
        error={error}
        onRetry={refetch}
        rowHref={(r) => `/requisitions/${r.id}`}
        emptyTitle="No requisitions match these filters"
        emptyBody="Nothing here matches the filters you have set. Clear them to see the whole board, or raise a new requisition."
        emptyAction={
          activeFilters > 0
            ? <Button size="sm" variant="outline" onClick={clearFilters}>Clear filters</Button>
            : <Button size="sm" asChild><Link to="/requisitions/new"><Plus className="size-4" /> New requisition</Link></Button>
        }
      />

      <SpecNote>
        Requisitions waiting on a client for missing fields stay visible here but are excluded from matching.
        A requisition whose rate reference found no rate card line is flagged, never blocked.
      </SpecNote>
    </>
  )
}
