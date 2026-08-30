import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { Link } from 'react-router-dom'
import { api, lookup } from '@/mocks/api'
import { PageHeader, StatCard, SpecNote } from '@/components/common/page'
import { DataTable, FilterBar, type Column } from '@/components/common/data-table'
import { StatusBadge, Pill } from '@/components/common/indicators'
import { Button } from '@/components/ui/button'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { fmtDateTime, titleCase } from '@/lib/format'
import type { ClientLink } from '@/types'
import { ExternalLink, RotateCw, Link2 } from 'lucide-react'

export function LinkLog() {
  const [type, setType] = useState('all')
  const [state, setState] = useState('all')
  const filters = { type: type === 'all' ? undefined : type, state: state === 'all' ? undefined : state }
  const { data, isLoading, error, refetch } = useQuery({ queryKey: ['links', filters], queryFn: () => api.links(filters) })

  const columns: Column<ClientLink>[] = [
    {
      key: 'type', header: 'Link type',
      cell: (l) => (
        <div className="min-w-[170px]">
          <p className="text-sm font-medium">{titleCase(l.linkTypeCode)}</p>
          {l.linkTypeCode === 'day_90_retention' && <Pill tone="info">Billing trigger</Pill>}
          {['day_30_check_in', 'day_60_check_in'].includes(l.linkTypeCode) && <Pill tone="muted">Signal only</Pill>}
        </div>
      ),
    },
    { key: 'client', header: 'Client', cell: (l) => lookup.clientName(l.clientId) },
    { key: 'to', header: 'Recipient', cell: (l) => <span className="text-sm">{lookup.contact(l.recipientId)?.fullName ?? '—'}</span> },
    { key: 'sent', header: 'Sent', cell: (l) => <span className="text-sm">{fmtDateTime(l.sentAt)}</span> },
    { key: 'opened', header: 'Opened', cell: (l) => <span className="text-muted-foreground text-sm">{l.firstOpenedAt ? fmtDateTime(l.firstOpenedAt) : '—'}</span> },
    { key: 'answered', header: 'Answered', cell: (l) => <span className="text-sm">{l.answeredAt ? fmtDateTime(l.answeredAt) : '—'}</span> },
    {
      key: 'state', header: 'State',
      cell: (l) => (
        <div className="flex flex-col gap-1">
          <StatusBadge status={l.state} />
          {l.state === 'deemed' && <span className="text-muted-foreground text-[11px]">expired without an answer · {l.deemedWindowDays}d {l.deemedWindowSource === 'client' ? 'client window' : 'platform default'}</span>}
        </div>
      ),
    },
    {
      key: 'act', header: '',
      cell: (l) => (
        <div className="flex gap-1.5">
          <Button size="sm" variant="outline" asChild onClick={(e) => e.stopPropagation()}>
            <Link to={`/l/${l.token}`} target="_blank"><ExternalLink className="size-3.5" /> Open</Link>
          </Button>
          {['sent', 'opened'].includes(l.state) && <Button size="sm" variant="ghost" onClick={(e) => e.stopPropagation()}><RotateCw className="size-3.5" /></Button>}
        </div>
      ),
    },
  ]

  return (
    <>
      <PageHeader
        title="Client links"
        description="Every tokenised link issued, opened and answered. This is the entire client relationship in Release 1 — there is no client login until the portal ships, so every client interaction happens here."
      />
      <div className="mb-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard label="Awaiting an answer" value={data?.filter((l) => ['sent', 'opened'].includes(l.state)).length ?? '—'} tone="warning" icon={Link2} />
        <StatCard label="Answered" value={data?.filter((l) => l.state === 'answered').length ?? '—'} tone="success" />
        <StatCard label="Deemed after the window" value={data?.filter((l) => l.state === 'deemed').length ?? '—'} hint="Only day-90 and timesheet types can be deemed" />
        <StatCard label="Day-90 billing triggers" value={data?.filter((l) => l.linkTypeCode === 'day_90_retention').length ?? '—'} />
      </div>
      <FilterBar>
        <Select value={type} onValueChange={setType}>
          <SelectTrigger size="sm" className="w-[210px]"><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Any link type</SelectItem>
            {['shortlist_response', 'day_30_check_in', 'day_60_check_in', 'day_90_retention', 'timesheet_approval'].map((t) => <SelectItem key={t} value={t}>{titleCase(t)}</SelectItem>)}
          </SelectContent>
        </Select>
        <Select value={state} onValueChange={setState}>
          <SelectTrigger size="sm" className="w-[160px]"><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Any state</SelectItem>
            {['issued', 'sent', 'opened', 'answered', 'expired', 'deemed', 'revoked'].map((s) => <SelectItem key={s} value={s}>{titleCase(s)}</SelectItem>)}
          </SelectContent>
        </Select>
        <p className="text-muted-foreground ml-auto text-xs">Open any link to answer it as the client would — no password needed.</p>
      </FilterBar>
      <DataTable rows={data?.slice(0, 40)} columns={columns} loading={isLoading} error={error} onRetry={refetch} emptyTitle="No links match" emptyBody="Links are issued when a shortlist is submitted, a trial check-in falls due, or a timesheet is sent for approval." dense />
      <SpecNote>
        A link that expired without a response and moved to deemed is visibly marked as such. Reissuing produces a
        new token and invalidates the original. Finance can read this log without recruiter permissions, because
        it is the evidence behind a billing query.
      </SpecNote>
    </>
  )
}
