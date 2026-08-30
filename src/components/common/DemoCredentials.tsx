import { KeyRound, Info, Copy, Check, Lightbulb } from 'lucide-react'
import { useState } from 'react'
import { cn } from '@/lib/utils'

interface Row { label: string; value: string; hint?: string }

/**
 * The demo hint banner that sits below every form in this prototype.
 * It tells you exactly what to type, because there is no backend to look
 * anything up against.
 */
export function DemoCredentials({
  title = 'Demo credentials',
  rows,
  note,
  className,
  tone = 'info',
}: {
  title?: string
  rows: Row[]
  note?: string
  className?: string
  tone?: 'info' | 'key' | 'tip'
}) {
  const [copied, setCopied] = useState<string | null>(null)
  const Icon = tone === 'key' ? KeyRound : tone === 'tip' ? Lightbulb : Info
  // A tip is something to do, not something to paste — no copy affordance, no monospace.
  const copyable = tone !== 'tip'

  const copy = (v: string) => {
    navigator.clipboard?.writeText(v)
    setCopied(v)
    setTimeout(() => setCopied(null), 1400)
  }

  return (
    <div
      className={cn(
        'rounded-lg border border-dashed bg-muted/40 p-3.5 text-sm',
        className,
      )}
    >
      <div className="flex items-center gap-2 font-medium text-foreground">
        <Icon className="size-4 shrink-0 text-primary" />
        <span>{title}</span>
      </div>
      <dl className="mt-2.5 space-y-1.5">
        {rows.map((r) => (
          <div key={r.label + r.value} className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
            <dt className="text-muted-foreground w-[104px] shrink-0 text-xs">{r.label}</dt>
            <dd className="flex min-w-0 items-center gap-1.5">
              {copyable ? (
                <button
                  type="button"
                  onClick={() => copy(r.value)}
                  className="group ring-border hover:ring-primary bg-background inline-flex items-center gap-1.5 rounded px-1.5 py-0.5 font-mono text-xs whitespace-nowrap ring-1 transition-colors"
                  title="Copy"
                >
                  {r.value}
                  {copied === r.value ? (
                    <Check className="size-3 text-[var(--success)]" />
                  ) : (
                    <Copy className="size-3 opacity-0 transition-opacity group-hover:opacity-60" />
                  )}
                </button>
              ) : (
                <span className="text-foreground text-sm font-medium">{r.value}</span>
              )}
              {r.hint && <span className="text-muted-foreground text-xs">{r.hint}</span>}
            </dd>
          </div>
        ))}
      </dl>
      {note && <p className="text-muted-foreground mt-2.5 text-xs leading-relaxed">{note}</p>}
    </div>
  )
}
