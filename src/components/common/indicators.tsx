import { cn } from '@/lib/utils'
import { Badge } from '@/components/ui/badge'
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip'
import { titleCase } from '@/lib/format'
import type * as T from '@/types'
import { AlertTriangle, Circle, PauseCircle } from 'lucide-react'

type Tone = 'neutral' | 'info' | 'success' | 'warning' | 'danger' | 'muted'

const TONE: Record<Tone, string> = {
  neutral: 'bg-secondary text-secondary-foreground border-transparent',
  info: 'bg-primary/10 text-primary border-primary/20',
  success: 'bg-[color-mix(in_oklab,var(--success)_14%,transparent)] text-[var(--success)] border-[color-mix(in_oklab,var(--success)_28%,transparent)]',
  warning: 'bg-[color-mix(in_oklab,var(--warning)_16%,transparent)] text-[color-mix(in_oklab,var(--warning)_78%,black)] border-[color-mix(in_oklab,var(--warning)_32%,transparent)] dark:text-[var(--warning)]',
  danger: 'bg-destructive/10 text-destructive border-destructive/20',
  muted: 'bg-muted text-muted-foreground border-transparent',
}

const STATUS_TONE: Record<string, Tone> = {
  // requisition
  incomplete: 'warning', awaiting_client: 'warning', complete: 'info', open: 'info',
  in_fulfilment: 'info', on_hold: 'muted', partially_filled: 'warning', filled: 'success',
  closed: 'muted', awaiting_approval: 'warning',
  // generic
  active: 'success', draft: 'muted', suspended: 'warning', expired: 'danger', terminated: 'danger',
  renewed: 'info', invited: 'info', deactivated: 'muted',
  // inbound
  received: 'info', identified: 'info', unmatched: 'danger', parsed: 'info',
  unparseable: 'warning', consumed: 'success', discarded: 'muted',
  // candidate
  registered: 'muted', profile_complete: 'info', verification_pending: 'warning',
  verified: 'success', partly_verified: 'warning', failed: 'danger',
  // verification
  queued: 'muted', in_progress: 'info', awaiting_registry: 'warning',
  awaiting_candidate: 'warning', manual_review: 'warning', resolved: 'success',
  // links
  issued: 'muted', sent: 'info', opened: 'info', answered: 'success', deemed: 'warning', revoked: 'danger',
  // selection / offer
  proposed: 'info', confirmed: 'info', held: 'warning', feedback_recorded: 'success',
  rescheduled: 'warning', cancelled: 'muted', generated: 'muted', signed: 'success',
  declined: 'danger', withdrawn: 'muted', accepted: 'success', rejected: 'danger',
  interview_requested: 'info',
  // placement
  offered: 'info', joined: 'info', in_trial: 'info', trial_survived: 'success',
  trial_ended: 'danger', dropped_out: 'danger',
  // attendance / timesheet
  expected: 'muted', checked_in: 'info', checked_out: 'success', no_show: 'danger',
  exception: 'warning', building: 'muted', built: 'info', internally_approved: 'info',
  sent_for_approval: 'warning', approved: 'success', deemed_approved: 'warning',
  queried: 'danger', invoiced: 'success', void: 'muted',
  // billing
  pending: 'warning', raised: 'success', exported: 'info', settled: 'success',
  part_settled: 'warning', written_off: 'muted',
  // jobs
  enqueued: 'muted', running: 'info', completed: 'success', dead_letter: 'danger',
  // messaging
  delivered: 'success', read: 'success', given_up: 'danger', suppressed: 'muted',
  not_required: 'muted', submitted: 'warning',
  // adapters
  api: 'success', manual: 'warning', disabled: 'muted',
}

export function StatusBadge({ status, className }: { status: string; className?: string }) {
  const tone = STATUS_TONE[status] ?? 'neutral'
  return (
    <Badge variant="outline" className={cn('font-medium', TONE[tone], className)}>
      {titleCase(status)}
    </Badge>
  )
}

export function Pill({ tone = 'neutral', children, className }: { tone?: Tone; children: React.ReactNode; className?: string }) {
  return (
    <span className={cn('inline-flex shrink-0 items-center gap-1 rounded-md border px-1.5 py-0.5 text-xs font-medium whitespace-nowrap', TONE[tone], className)}>
      {children}
    </span>
  )
}

/** Every verification outcome is green, amber or red — one component so the meaning never drifts. */
export function TrafficLight({ outcome, label }: { outcome?: T.TrafficLight; label?: string }) {
  const map = {
    green: { cls: 'fill-[var(--success)] text-[var(--success)]', text: 'Verified' },
    amber: { cls: 'fill-[var(--warning)] text-[var(--warning)]', text: 'Flagged' },
    red: { cls: 'fill-destructive text-destructive', text: 'Rejected' },
  } as const
  if (!outcome)
    return (
      <span className="text-muted-foreground inline-flex items-center gap-1.5 text-xs">
        <Circle className="size-2.5 opacity-40" /> Not run
      </span>
    )
  const m = map[outcome]
  return (
    <span className="inline-flex items-center gap-1.5 text-xs font-medium">
      <Circle className={cn('size-2.5', m.cls)} /> {label ?? m.text}
    </span>
  )
}

/** Availability freshness — decays over time, resets on a confirmed response. */
export function ConfidenceMeter({ value, lastConfirmed, compact }: { value: number; lastConfirmed?: string; compact?: boolean }) {
  const pct = Math.round(value * 100)
  const tone = value >= 0.7 ? 'var(--success)' : value >= 0.35 ? 'var(--warning)' : 'var(--destructive)'
  const label = value >= 0.7 ? 'Fresh' : value >= 0.35 ? 'Decaying' : 'Stale'
  const bar = (
    <div className="flex items-center gap-2">
      <div className="bg-muted h-1.5 w-14 overflow-hidden rounded-full">
        <div className="h-full rounded-full transition-all" style={{ width: `${pct}%`, background: tone }} />
      </div>
      {!compact && <span className="text-xs font-medium" style={{ color: tone }}>{label}</span>}
    </div>
  )
  return (
    <Tooltip>
      <TooltipTrigger asChild><div className="inline-block cursor-default">{bar}</div></TooltipTrigger>
      <TooltipContent>
        <p className="text-xs">Availability confidence {pct}%</p>
        <p className="text-xs opacity-80">
          {lastConfirmed ? `Last confirmed ${new Date(lastConfirmed).toLocaleDateString('en-IN', { day: '2-digit', month: 'short' })}` : 'Never confirmed'}
        </p>
      </TooltipContent>
    </Tooltip>
  )
}

/** Days open, excluding held days — the aging rule from M3. */
export function AgeIndicator({ days, heldDays = 0 }: { days: number; heldDays?: number }) {
  const tone = days > 30 ? 'text-destructive' : days > 14 ? 'text-[var(--warning)]' : 'text-muted-foreground'
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <span className={cn('inline-flex cursor-default items-center gap-1 text-sm tabular-nums', tone)}>
          {heldDays > 0 && <PauseCircle className="size-3.5" />}
          {days}d
        </span>
      </TooltipTrigger>
      <TooltipContent>
        <p className="text-xs">Aged {days} days from first reaching complete</p>
        {heldDays > 0 && <p className="text-xs opacity-80">{heldDays} held days excluded</p>}
      </TooltipContent>
    </Tooltip>
  )
}

export function PendencyChip({ cause, since }: { cause?: string; since?: string }) {
  if (!cause) return <span className="text-muted-foreground text-xs">—</span>
  const tone: Tone = cause === 'registry' ? 'warning' : cause === 'candidate' ? 'info' : 'muted'
  const days = since ? Math.max(0, Math.round((Date.now() - new Date(since).getTime()) / 86400000)) : 0
  return <Pill tone={tone}>Awaiting {cause} · {days}d</Pill>
}

export function FlagChip({ children }: { children: React.ReactNode }) {
  return (
    <span className="text-destructive inline-flex items-center gap-1 text-xs font-medium">
      <AlertTriangle className="size-3.5" /> {children}
    </span>
  )
}
