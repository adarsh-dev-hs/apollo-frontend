import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { Link, useParams } from 'react-router-dom'
import { api, actions, lookup } from '@/mocks/api'
import { PageHeader, StatCard, SpecNote, KeyValue } from '@/components/common/page'
import { DataTable, FilterBar, type Column } from '@/components/common/data-table'
import { StatusBadge, Pill } from '@/components/common/indicators'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Skeleton } from '@/components/ui/skeleton'
import { toast } from 'sonner'
import { fmtDate, fmtDateTime, inr, inrCompact, titleCase } from '@/lib/format'
import type { BillingTrigger, Invoice, Receivable } from '@/types'
import { Receipt, ShieldCheck, ArrowRight, FileDown, Wallet } from 'lucide-react'

export function Invoices() {
  const [type, setType] = useState('all')
  const [state, setState] = useState('all')
  const filters = { type: type === 'all' ? undefined : type, state: state === 'all' ? undefined : state }
  const { data, isLoading, error, refetch } = useQuery({ queryKey: ['invoices', filters], queryFn: () => api.invoices(filters) })

  const columns: Column<Invoice>[] = [
    { key: 'ref', header: 'Invoice', cell: (i) => (<div><p className="font-mono text-xs">{i.reference}</p><p className="text-muted-foreground text-xs">{fmtDate(i.raisedAt)}</p></div>) },
    {
      key: 'type', header: 'Type',
      cell: (i) => (
        <div>
          <Pill tone={i.invoiceType === 'permanent_placement' ? 'info' : 'neutral'}>{i.invoiceType === 'permanent_placement' ? 'Permanent' : 'Shift'}</Pill>
          <p className="text-muted-foreground mt-0.5 text-[11px]">{i.invoiceType === 'permanent_placement' ? 'from a day-90 record' : 'from an approved timesheet'}</p>
        </div>
      ),
    },
    { key: 'client', header: 'Client', cell: (i) => lookup.clientName(i.clientId) },
    { key: 'period', header: 'Period', cell: (i) => <span className="text-sm">{i.periodStart ? `${fmtDate(i.periodStart)} – ${fmtDate(i.periodEnd)}` : '—'}</span> },
    { key: 'sub', header: 'Subtotal', cell: (i) => <span className="tabular-nums">{inr(i.subtotal)}</span> },
    { key: 'tax', header: 'GST 18%', cell: (i) => <span className="text-muted-foreground tabular-nums">{inr(i.tax)}</span> },
    { key: 'total', header: 'Total', cell: (i) => <span className="font-medium tabular-nums">{inr(i.total)}</span> },
    { key: 'cv', header: 'Contract', cell: (i) => <span className="text-muted-foreground text-xs">v{i.contractVersion}</span> },
    { key: 'state', header: 'State', cell: (i) => <StatusBadge status={i.state} /> },
  ]

  const perm = data?.filter((i) => i.invoiceType === 'permanent_placement') ?? []
  const shift = data?.filter((i) => i.invoiceType === 'shift') ?? []

  return (
    <>
      <PageHeader
        title="Invoices"
        description="Two paths. A permanent placement invoices from the day-90 retention record; a contractual engagement — including a locum doctor paid per session — invoices from the approved timesheet. The trigger follows the service line, not the candidate category."
        actions={<Button variant="outline" size="sm"><FileDown className="size-3.5" /> Export to finance</Button>}
      />
      <div className="mb-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard label="Permanent invoices" value={perm.length} icon={Receipt} hint={inrCompact(perm.reduce((a, i) => a + i.total, 0))} />
        <StatCard label="Shift invoices" value={shift.length} icon={Receipt} hint={inrCompact(shift.reduce((a, i) => a + i.total, 0))} />
        <StatCard label="Raised this period" value={data?.length ?? '—'} tone="success" />
        <StatCard label="Total billed" value={inrCompact(data?.reduce((a, i) => a + i.total, 0) ?? 0)} />
      </div>
      <FilterBar>
        <Select value={type} onValueChange={setType}>
          <SelectTrigger size="sm" className="w-[190px]"><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Both types</SelectItem>
            <SelectItem value="permanent_placement">Permanent placement</SelectItem>
            <SelectItem value="shift">Shift</SelectItem>
          </SelectContent>
        </Select>
        <Select value={state} onValueChange={setState}>
          <SelectTrigger size="sm" className="w-[150px]"><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Any state</SelectItem>
            {['draft', 'raised', 'exported', 'cancelled'].map((s) => <SelectItem key={s} value={s}>{s}</SelectItem>)}
          </SelectContent>
        </Select>
      </FilterBar>
      <DataTable rows={data} columns={columns} loading={isLoading} error={error} onRetry={refetch} rowHref={(i) => `/invoices/${i.id}`} emptyTitle="No invoices match" emptyBody="Invoices are raised from a confirmed billing trigger." />
      <SpecNote>Each invoice records which contract version supplied its terms, and finance can trace any invoice back to its trigger evidence in two clicks.</SpecNote>
    </>
  )
}

export function InvoiceDetail() {
  const { id = '' } = useParams()
  const { data: inv, isLoading } = useQuery({ queryKey: ['invoice', id], queryFn: () => api.invoice(id) })
  const { data: triggers } = useQuery({ queryKey: ['billingTriggers'], queryFn: api.billingTriggers })
  if (isLoading) return <Skeleton className="h-64" />
  if (!inv) return <p className="text-muted-foreground">Invoice not found.</p>
  const trg = triggers?.find((t) => t.id === inv.billingTriggerId)

  return (
    <>
      <PageHeader
        breadcrumb={[{ label: 'Billing', to: '/invoices' }, { label: inv.reference }]}
        title={inv.reference}
        badge={<><StatusBadge status={inv.state} /><Pill tone={inv.invoiceType === 'permanent_placement' ? 'info' : 'neutral'}>{titleCase(inv.invoiceType)}</Pill></>}
        description={`${lookup.clientName(inv.clientId)} · raised ${fmtDate(inv.raisedAt)} · contract v${inv.contractVersion}`}
      />
      <div className="grid gap-5 lg:grid-cols-[1fr_340px]">
        <Card>
          <CardHeader><CardTitle className="text-sm">Lines</CardTitle></CardHeader>
          <CardContent>
            <table className="w-full text-sm">
              <thead className="text-muted-foreground border-b text-left text-xs">
                <tr><th className="py-2">Description</th><th>Basis</th><th className="text-right">Amount</th></tr>
              </thead>
              <tbody>
                {inv.lines.map((l) => (
                  <tr key={l.id} className="border-b last:border-0">
                    <td className="py-2.5">{l.description}</td>
                    <td className="text-muted-foreground text-xs">{l.basis}</td>
                    <td className="text-right tabular-nums">{inr(l.amount)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            <dl className="mt-4 space-y-1.5 border-t pt-4 text-sm">
              <div className="flex justify-between"><dt className="text-muted-foreground">Subtotal</dt><dd className="tabular-nums">{inr(inv.subtotal)}</dd></div>
              <div className="flex justify-between"><dt className="text-muted-foreground">GST 18%</dt><dd className="tabular-nums">{inr(inv.tax)}</dd></div>
              <div className="flex justify-between text-base font-semibold"><dt>Total</dt><dd className="tabular-nums">{inr(inv.total)}</dd></div>
            </dl>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex-row items-center gap-2 space-y-0">
            <ShieldCheck className="text-primary size-4" />
            <CardTitle className="text-sm">The evidence behind this invoice</CardTitle>
          </CardHeader>
          <CardContent>
            {trg ? (
              <>
                <KeyValue columns={1} items={[
                  { label: 'Trigger type', value: trg.triggerType === 'retention_day_90' ? 'Day-90 retention record' : 'Approved timesheet' },
                  { label: 'Basis', value: <Pill tone={trg.basis === 'deemed' ? 'warning' : 'success'}>{titleCase(trg.basis)}</Pill> },
                  { label: 'Who confirmed', value: trg.recipientName ?? 'No response — deemed after the window' },
                  { label: 'When', value: fmtDateTime(trg.occurredAt) },
                  { label: 'Contract version read', value: `v${trg.contractVersion} — snapshotted at the trigger` },
                ]} />
                <div className="mt-4">
                  <p className="text-muted-foreground mb-2 text-xs font-medium">Terms snapshot</p>
                  <pre className="bg-muted rounded-md p-2.5 font-mono text-[11px]">{JSON.stringify(trg.termsSnapshot, null, 2)}</pre>
                </div>
                {trg.placementId && (
                  <Button variant="outline" size="sm" className="mt-4 w-full" asChild>
                    <Link to={`/placements/${trg.placementId}`}>Open the placement <ArrowRight className="size-3.5" /></Link>
                  </Button>
                )}
                {trg.timesheetId && (
                  <Button variant="outline" size="sm" className="mt-4 w-full" asChild>
                    <Link to={`/timesheets/${trg.timesheetId}`}>Open the timesheet <ArrowRight className="size-3.5" /></Link>
                  </Button>
                )}
              </>
            ) : <p className="text-muted-foreground text-sm">Trigger record not found.</p>}
            <SpecNote>Two clicks from an invoice to the evidence that justified it. The terms are snapshotted, not re-resolved, so a later contract amendment cannot change what this invoice was defended by.</SpecNote>
          </CardContent>
        </Card>
      </div>
    </>
  )
}

export function BillingEvidence() {
  const qc = useQueryClient()
  const { data, isLoading, error, refetch } = useQuery({ queryKey: ['billingTriggers'], queryFn: api.billingTriggers })
  const raise = useMutation({
    mutationFn: (tid: string) => actions.raiseInvoice(tid),
    onSuccess: (inv) => { qc.invalidateQueries({ queryKey: ['billingTriggers'] }); qc.invalidateQueries({ queryKey: ['invoices'] }); qc.invalidateQueries({ queryKey: ['receivables'] }); toast.success(`Raised ${inv.reference}`, { description: 'The receivable is now open.' }) },
    onError: (e) => toast.error((e as Error).message),
  })

  const columns: Column<BillingTrigger>[] = [
    {
      key: 'type', header: 'Trigger',
      cell: (b) => (
        <div className="min-w-[180px]">
          <p className="text-sm font-medium">{b.triggerType === 'retention_day_90' ? 'Day-90 retention' : 'Approved timesheet'}</p>
          <p className="text-muted-foreground font-mono text-xs">{b.placementId ?? b.timesheetId}</p>
        </div>
      ),
    },
    { key: 'client', header: 'Client', cell: (b) => lookup.clientName(b.clientId) },
    {
      key: 'basis', header: 'How it was established',
      cell: (b) => (
        <div className="flex items-center gap-2">
          <Pill tone={b.basis === 'deemed' ? 'warning' : 'success'}>{titleCase(b.basis)}</Pill>
          {b.basis === 'deemed' && <span className="text-muted-foreground text-xs">no response within the window</span>}
        </div>
      ),
    },
    { key: 'who', header: 'Who confirmed', cell: (b) => <span className="text-sm">{b.recipientName ?? <span className="text-muted-foreground">—</span>}</span> },
    { key: 'when', header: 'When', cell: (b) => <span className="text-sm">{fmtDateTime(b.occurredAt)}</span> },
    { key: 'cv', header: 'Terms', cell: (b) => <span className="text-muted-foreground text-xs">contract v{b.contractVersion}</span> },
    { key: 'state', header: 'State', cell: (b) => <StatusBadge status={b.state} /> },
    {
      key: 'act', header: '',
      cell: (b) => b.state === 'confirmed'
        ? <Button size="sm" onClick={() => raise.mutate(b.id)} disabled={raise.isPending}><Receipt className="size-3.5" /> Raise invoice</Button>
        : null,
    },
  ]

  return (
    <>
      <PageHeader
        title="Billing evidence"
        description="Every trigger record an invoice was, or can be, raised against — who acknowledged, when, and against which contract terms. An acknowledged trigger is visibly distinguished from a deemed-confirmed one."
      />
      <div className="mb-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard label="Confirmed, not yet invoiced" value={data?.filter((b) => b.state === 'confirmed').length ?? '—'} tone="warning" />
        <StatCard label="Acknowledged by a person" value={data?.filter((b) => b.basis === 'acknowledged').length ?? '—'} tone="success" />
        <StatCard label="Deemed after the window" value={data?.filter((b) => b.basis === 'deemed').length ?? '—'} hint="As valid an input as an explicit answer" />
        <StatCard label="Consumed by an invoice" value={data?.filter((b) => b.state === 'consumed').length ?? '—'} />
      </div>
      <DataTable rows={data} columns={columns} loading={isLoading} error={error} onRetry={refetch} emptyTitle="No trigger records yet" emptyBody="A day-90 answer or an approved timesheet creates one." />
      <SpecNote>
        A duplicate trigger cannot produce a second invoice for the same placement — try raising one twice and it
        refuses. The record is immutable and stays queryable long after the placement closes, which is what makes
        a billing dispute answerable.
      </SpecNote>
    </>
  )
}

export function Receivables() {
  const { data, isLoading, error, refetch } = useQuery({ queryKey: ['receivables'], queryFn: api.receivables })
  const columns: Column<Receivable>[] = [
    { key: 'inv', header: 'Invoice', cell: (r) => <Link to={`/invoices/${r.invoiceId}`} className="font-mono text-xs text-primary hover:underline" onClick={(e) => e.stopPropagation()}>{r.invoiceId}</Link> },
    { key: 'client', header: 'Client', cell: (r) => lookup.clientName(r.clientId) },
    { key: 'due', header: 'Amount due', cell: (r) => <span className="tabular-nums">{inr(r.amountDue)}</span> },
    { key: 'settled', header: 'Settled', cell: (r) => <span className="text-muted-foreground tabular-nums">{r.amountSettled ? inr(r.amountSettled) : '—'}</span> },
    { key: 'open', header: 'Outstanding', cell: (r) => <span className="font-medium tabular-nums">{inr(r.amountDue - r.amountSettled)}</span> },
    { key: 'date', header: 'Due date', cell: (r) => <span className="text-sm">{fmtDate(r.dueDate)}</span> },
    {
      key: 'age', header: 'Ageing',
      cell: (r) => r.daysOverdue > 0
        ? <Pill tone={r.daysOverdue > 30 ? 'danger' : 'warning'}>{r.daysOverdue}d overdue</Pill>
        : <span className="text-muted-foreground text-sm">Within terms</span>,
    },
    { key: 'state', header: 'State', cell: (r) => <StatusBadge status={r.state} /> },
  ]
  const outstanding = data?.filter((r) => r.state !== 'settled').reduce((a, r) => a + (r.amountDue - r.amountSettled), 0) ?? 0

  return (
    <>
      <PageHeader
        title="Money owed"
        description="Raised and unpaid, by client. The chain ends here in Release 1 — payment receipt, reconciliation, TDS, dunning and credit notes all arrive with collections."
      />
      <div className="mb-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard label="Outstanding" value={inrCompact(outstanding)} icon={Wallet} tone="warning" />
        <StatCard label="Overdue" value={data?.filter((r) => r.daysOverdue > 0).length ?? '—'} tone="danger" hint="Ageing is displayed but not acted on" />
        <StatCard label="Part settled" value={data?.filter((r) => r.state === 'part_settled').length ?? '—'} />
        <StatCard label="Settled" value={data?.filter((r) => r.state === 'settled').length ?? '—'} tone="success" />
      </div>
      <DataTable rows={data} columns={columns} loading={isLoading} error={error} onRetry={refetch} emptyTitle="Nothing owed" emptyBody="A receivable opens against every raised invoice." />
      <SpecNote>
        Ageing is shown but nothing is chased — dunning is explicitly out of Release 1. The receivable is
        exportable so the eventual finance system attaches without reopening the module, which matters because
        nobody has named that system yet.
      </SpecNote>
    </>
  )
}
