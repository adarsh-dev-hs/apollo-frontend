import { useQuery } from '@tanstack/react-query'
import { charts, api } from '@/mocks/api'
import { PageHeader, StatCard, SpecNote, Section } from '@/components/common/page'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Pill } from '@/components/common/indicators'
import { inr, inrCompact, num } from '@/lib/format'
import {
  Bar, BarChart, CartesianGrid, Cell, Line, LineChart, ResponsiveContainer,
  Tooltip as RTooltip, XAxis, YAxis, Legend, Area, AreaChart,
} from 'recharts'
import { Download, Clock } from 'lucide-react'

const AXIS = { stroke: 'var(--muted-foreground)', fontSize: 11 }
const TOOLTIP = {
  contentStyle: { background: 'var(--popover)', border: '1px solid var(--border)', borderRadius: 8, fontSize: 12 },
  labelStyle: { color: 'var(--popover-foreground)' },
}

function AsAt() {
  return (
    <p className="text-muted-foreground mb-4 flex items-center gap-1.5 text-xs">
      <Clock className="size-3.5" /> Marts last refreshed overnight. Reports read the event spine, never the operational tables.
    </p>
  )
}

export function ReportFunnel() {
  const d = charts.funnel
  return (
    <>
      <PageHeader title="Funnel" description="How many requisitions reach each stage through to placement, and the drop between. Computed from status transitions, so it is correct retrospectively." actions={<Button variant="outline" size="sm"><Download className="size-3.5" /> Export</Button>} />
      <AsAt />
      <Card>
        <CardContent className="pt-6">
          <ResponsiveContainer width="100%" height={320}>
            <BarChart data={d} layout="vertical" margin={{ left: 20 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" horizontal={false} />
              <XAxis type="number" {...AXIS} />
              <YAxis type="category" dataKey="stage" width={130} {...AXIS} />
              <RTooltip {...TOOLTIP} />
              <Bar dataKey="count" radius={[0, 6, 6, 0]}>
                {d.map((_, i) => <Cell key={i} fill={`color-mix(in oklab, var(--chart-1) ${100 - i * 9}%, var(--muted))`} />)}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
          <div className="mt-4 grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
            {d.slice(0, -1).map((s, i) => {
              const next = d[i + 1]
              const drop = Math.round(((s.count - next.count) / s.count) * 100)
              return (
                <div key={s.stage} className="rounded-md border p-2.5">
                  <p className="text-muted-foreground text-xs">{s.stage} → {next.stage}</p>
                  <p className="mt-0.5 text-sm font-medium">{100 - drop}% carried · <span className="text-destructive">{drop}% lost</span></p>
                </div>
              )
            })}
          </div>
          <SpecNote>Without the event foundation written at the time the work happened, this report could not cover the earlier period at all.</SpecNote>
        </CardContent>
      </Card>
    </>
  )
}

export function ReportFill() {
  return (
    <>
      <PageHeader title="Fill and time to fill" description="Proportion of positions filled, and how long requisitions take — measured from first reaching complete, excluding held days." />
      <AsAt />
      <div className="grid gap-5 lg:grid-cols-2">
        <Card>
          <CardHeader><CardTitle className="text-sm">Fill rate and time to fill by month</CardTitle></CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={280}>
              <LineChart data={charts.fillSeries}>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
                <XAxis dataKey="month" {...AXIS} />
                <YAxis yAxisId="l" {...AXIS} />
                <YAxis yAxisId="r" orientation="right" {...AXIS} />
                <RTooltip {...TOOLTIP} />
                <Legend wrapperStyle={{ fontSize: 12 }} />
                <Line yAxisId="l" type="monotone" dataKey="fillRate" name="Fill rate %" stroke="var(--chart-1)" strokeWidth={2} dot={false} />
                <Line yAxisId="r" type="monotone" dataKey="timeToFill" name="Days to fill" stroke="var(--chart-4)" strokeWidth={2} dot={false} />
              </LineChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle className="text-sm">Time-to-fill distribution</CardTitle>
            <p className="text-muted-foreground text-xs">Distribution, not only an average — the tail is the operational problem.</p>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={280}>
              <BarChart data={charts.timeToFillDistribution}>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
                <XAxis dataKey="band" {...AXIS} />
                <YAxis {...AXIS} />
                <RTooltip {...TOOLTIP} />
                <Bar dataKey="count" fill="var(--chart-2)" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      </div>
      <SpecNote>Fill rate by recruiter is only possible because the allocation record was written from day one — it cannot be computed retrospectively.</SpecNote>
    </>
  )
}

export function ReportTrialSurvival() {
  const { data: placements } = useQuery({ queryKey: ['placements', {}], queryFn: () => api.placements({}) })
  const atRisk = placements?.filter((p) => p.state === 'in_trial').reduce((a, p) => a + Math.round(p.ctc * 0.055), 0) ?? 0
  return (
    <>
      <PageHeader title="Trial survival" description="What proportion of placements last to day 90 — reported across the full curve, not only the final outcome, because day 90 is also when Apollo gets paid." />
      <AsAt />
      <div className="mb-5 grid gap-3 sm:grid-cols-3">
        <StatCard label="Survived to day 90" value="78%" tone="success" />
        <StatCard label="Revenue at risk" value={inrCompact(atRisk)} tone="warning" hint="Placements still inside their trial" />
        <StatCard label="Median day lost" value="Day 34" hint="Where drop-outs cluster" />
      </div>
      <Card>
        <CardHeader><CardTitle className="text-sm">Survival curve by candidate category</CardTitle></CardHeader>
        <CardContent>
          <ResponsiveContainer width="100%" height={320}>
            <AreaChart data={charts.survivalCurve}>
              <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
              <XAxis dataKey="day" {...AXIS} />
              <YAxis domain={[60, 100]} {...AXIS} />
              <RTooltip {...TOOLTIP} />
              <Legend wrapperStyle={{ fontSize: 12 }} />
              <Area type="monotone" dataKey="nurses" name="Nurses" stroke="var(--chart-1)" fill="var(--chart-1)" fillOpacity={0.12} strokeWidth={2} />
              <Area type="monotone" dataKey="doctors" name="Doctors" stroke="var(--chart-2)" fill="var(--chart-2)" fillOpacity={0.12} strokeWidth={2} />
              <Area type="monotone" dataKey="allied" name="Allied health" stroke="var(--chart-4)" fill="var(--chart-4)" fillOpacity={0.12} strokeWidth={2} />
            </AreaChart>
          </ResponsiveContainer>
          <SpecNote>Drop-out reasons come from the structured taxonomy recorded at the point of drop-out, which is why revenue at risk is calculable rather than estimated.</SpecNote>
        </CardContent>
      </Card>
    </>
  )
}

export function ReportStageLoss() {
  return (
    <>
      <PageHeader title="Where candidates drop out" description="Stage-level loss by client and by recruiter. Loss by recruiter cannot be produced at all without the allocation record, which is why that field was never optional." />
      <AsAt />
      <Card className="mb-5">
        <CardHeader><CardTitle className="text-sm">Loss by stage</CardTitle></CardHeader>
        <CardContent>
          <ResponsiveContainer width="100%" height={300}>
            <BarChart data={charts.stageLoss} margin={{ left: 10 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
              <XAxis dataKey="stage" {...AXIS} angle={-12} textAnchor="end" height={70} interval={0} />
              <YAxis {...AXIS} />
              <RTooltip {...TOOLTIP} />
              <Bar dataKey="lost" name="Candidates lost" fill="var(--chart-5)" radius={[6, 6, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </CardContent>
      </Card>
      <Card>
        <CardHeader><CardTitle className="text-sm">Leading reason at each stage</CardTitle></CardHeader>
        <CardContent>
          <ul className="space-y-2">
            {charts.stageLoss.map((s) => (
              <li key={s.stage} className="flex flex-wrap items-center justify-between gap-3 rounded-md border p-3">
                <span className="text-sm font-medium">{s.stage}</span>
                <div className="flex items-center gap-3">
                  <Pill tone="muted">{s.reason}</Pill>
                  <span className="text-destructive text-sm tabular-nums">−{s.lost}</span>
                </div>
              </li>
            ))}
          </ul>
          <SpecNote>Reasons come from the structured rejection taxonomy, never free text — that is the difference between a report and a folder of notes.</SpecNote>
        </CardContent>
      </Card>
    </>
  )
}

export function ReportPerformance() {
  return (
    <>
      <PageHeader title="Channel and recruiter performance" description="Which intake channels and which recruiters actually produce placements. Verbal capture is measurable rather than invisible, because it is recorded with its source and capturing recruiter." />
      <AsAt />
      <Section title="Intake channel">
        <Card><CardContent className="pt-6">
          <ResponsiveContainer width="100%" height={280}>
            <BarChart data={charts.channelPerformance}>
              <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
              <XAxis dataKey="channel" {...AXIS} />
              <YAxis {...AXIS} />
              <RTooltip {...TOOLTIP} />
              <Legend wrapperStyle={{ fontSize: 12 }} />
              <Bar dataKey="requisitions" name="Requisitions" fill="var(--chart-1)" radius={[6, 6, 0, 0]} />
              <Bar dataKey="placements" name="Placements" fill="var(--chart-3)" radius={[6, 6, 0, 0]} />
              <Bar dataKey="completeness" name="Completeness at intake %" fill="var(--chart-4)" radius={[6, 6, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
          <SpecNote>Channel quality includes completeness at intake, which is the whole value case for multi-channel ingestion — a channel that arrives 44% complete costs chase effort a structured feed does not.</SpecNote>
        </CardContent></Card>
      </Section>
      <Section title="Recruiter">
        <Card><CardContent className="pt-6">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="text-muted-foreground border-b text-left text-xs">
                <tr><th className="py-2">Recruiter</th><th>Type</th><th>Held</th><th>Fill rate</th><th>Time to fill</th><th className="text-right">Placements</th></tr>
              </thead>
              <tbody>
                {charts.recruiterPerformance.map((r) => (
                  <tr key={r.name} className="border-b last:border-0">
                    <td className="py-2.5 font-medium">{r.name}</td>
                    <td><Pill tone="muted">{r.isSiteResident ? 'Site-resident' : 'Floating'}</Pill></td>
                    <td className="tabular-nums">{r.held}<span className="text-muted-foreground text-xs"> / 16</span></td>
                    <td className="tabular-nums">{r.fillRate}%</td>
                    <td className="tabular-nums">{r.timeToFill}d</td>
                    <td className="text-right tabular-nums">{r.placements}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <SpecNote>Site-resident and floating recruiters are comparable only because site attribution exists on the user record. Load against the 15–16 operating norm is displayed, never enforced.</SpecNote>
        </CardContent></Card>
      </Section>
    </>
  )
}

export function ReportRateVariance() {
  const d = charts.rateVariance
  return (
    <>
      <PageHeader title="Rate variance" description="What was agreed against the standard rate, split by client, role, specialty and acuity. The specialty breakdown is only possible because the attribute set sits on the requisition." />
      <AsAt />
      <Card>
        <CardContent className="pt-6">
          <ResponsiveContainer width="100%" height={300}>
            <BarChart data={d}>
              <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
              <XAxis dataKey="client" {...AXIS} angle={-12} textAnchor="end" height={60} interval={0} />
              <YAxis {...AXIS} />
              <RTooltip {...TOOLTIP} />
              <Bar dataKey="variancePct" name="Variance %" radius={[6, 6, 0, 0]}>
                {d.map((r, i) => <Cell key={i} fill={r.variancePct >= 0 ? 'var(--chart-3)' : 'var(--destructive)'} />)}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
          <div className="mt-5 overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="text-muted-foreground border-b text-left text-xs">
                <tr><th className="py-2">Client</th><th>Specialty</th><th>Baseline</th><th>Agreed</th><th className="text-right">Variance</th></tr>
              </thead>
              <tbody>
                {d.map((r, i) => (
                  <tr key={i} className="border-b last:border-0">
                    <td className="py-2">{r.client}</td>
                    <td>{r.specialty}</td>
                    <td className="tabular-nums">{inr(r.baseline)}</td>
                    <td className="tabular-nums">{inr(r.agreed)}</td>
                    <td className={`text-right tabular-nums ${r.variancePct < 0 ? 'text-destructive' : 'text-[var(--success)]'}`}>{r.variancePct > 0 ? '+' : ''}{r.variancePct}%</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>
    </>
  )
}

export function ReportMonthlyPack() {
  const months = ['August 2026', 'July 2026', 'June 2026', 'May 2026']
  return (
    <>
      <PageHeader title="Monthly pack" description="The management pack, generated on a schedule rather than assembled by hand. Composition is configurable, so the pack can change without a deployment." />
      <div className="grid gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader><CardTitle className="text-sm">Generated packs</CardTitle></CardHeader>
          <CardContent>
            <ul className="space-y-2">
              {months.map((m, i) => (
                <li key={m} className="flex items-center justify-between gap-3 rounded-md border p-3">
                  <div>
                    <p className="text-sm font-medium">{m}</p>
                    <p className="text-muted-foreground text-xs">{i === 0 ? 'Scheduled — generates on the 1st' : 'Ready'}</p>
                  </div>
                  {i === 0 ? <Pill tone="warning">Scheduled</Pill> : <Button size="sm" variant="outline"><Download className="size-3.5" /> Download</Button>}
                </li>
              ))}
            </ul>
          </CardContent>
        </Card>
        <Card>
          <CardHeader><CardTitle className="text-sm">Composition</CardTitle></CardHeader>
          <CardContent>
            <ul className="space-y-1.5 text-sm">
              {['Funnel and stage conversion', 'Fill rate and time to fill', 'Trial survival curve', 'Stage-level loss by client and recruiter', 'Channel and recruiter performance', 'Rate agreed against baseline', 'Open requisitions aged over 30 days'].map((x) => (
                <li key={x} className="flex items-center gap-2"><span className="bg-primary size-1.5 rounded-full" />{x}</li>
              ))}
            </ul>
            <SpecNote>Who receives the pack, in what format and by what route is not stated anywhere — so it generates and is downloadable, but nothing is emailed automatically until recipients are named.</SpecNote>
          </CardContent>
        </Card>
      </div>
      <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard label="Requisitions raised" value={num(268)} />
        <StatCard label="Placements made" value={num(44)} />
        <StatCard label="Day-90 confirmations" value={num(33)} tone="success" />
        <StatCard label="Billed" value={inrCompact(8940000)} />
      </div>
    </>
  )
}
