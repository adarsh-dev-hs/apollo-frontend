import { cn } from '@/lib/utils'
import { Card, CardContent } from '@/components/ui/card'
import { Link, useLocation } from 'react-router-dom'
import { ArrowRight, ChevronRight, type LucideIcon } from 'lucide-react'
import { locate } from '@/components/layout/nav'

export function PageHeader({
  title, description, actions, breadcrumb, badge,
}: {
  title: string
  description?: string
  actions?: React.ReactNode
  /** Omit it and the trail is derived from the navigation — every screen gets one for free. */
  breadcrumb?: Array<{ label: string; to?: string }>
  badge?: React.ReactNode
}) {
  const { pathname } = useLocation()
  const here = locate(pathname)
  const trail =
    breadcrumb ??
    (here
      ? [{ label: here.group.label }, { label: here.item.label, to: here.item.to !== pathname ? here.item.to : undefined }]
      : undefined)

  return (
    <div className="mb-5">
      {trail && (
        <nav aria-label="Breadcrumb" className="text-muted-foreground mb-2 flex flex-wrap items-center gap-1 text-xs">
          {trail.map((b, i) => (
            <span key={i} className="flex items-center gap-1">
              {i > 0 && <ChevronRight className="size-3 opacity-60" />}
              {b.to ? <Link to={b.to} className="hover:text-foreground transition-colors">{b.label}</Link> : <span>{b.label}</span>}
            </span>
          ))}
        </nav>
      )}
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2.5">
            <h1 className="text-xl font-semibold tracking-tight">{title}</h1>
            {badge}
          </div>
          {description && <p className="text-muted-foreground mt-1 max-w-3xl text-sm leading-relaxed">{description}</p>}
        </div>
        {actions && <div className="flex shrink-0 flex-wrap items-center gap-2">{actions}</div>}
      </div>
    </div>
  )
}

export function StatCard({
  label, value, hint, tone, icon: Icon, to,
}: {
  label: string
  value: React.ReactNode
  hint?: string
  tone?: 'default' | 'warning' | 'danger' | 'success'
  icon?: LucideIcon
  to?: string
}) {
  const color =
    tone === 'danger' ? 'text-destructive' : tone === 'warning' ? 'text-[var(--warning)]' : tone === 'success' ? 'text-[var(--success)]' : ''
  const inner = (
    <Card className={cn('group/stat gap-0 py-4 transition-colors', to && 'hover:border-primary/40 hover:bg-accent/40')}>
      <CardContent className="px-4">
        <div className="flex items-start justify-between gap-2">
          <p className="text-muted-foreground text-xs font-medium">{label}</p>
          {Icon
            ? <Icon className="text-muted-foreground size-4 shrink-0" />
            : to && <ArrowRight className="text-muted-foreground size-4 shrink-0 opacity-0 transition-opacity group-hover/stat:opacity-100" />}
        </div>
        <p className={cn('mt-1.5 text-2xl font-semibold tabular-nums tracking-tight', color)}>{value}</p>
        {hint && <p className="text-muted-foreground mt-0.5 text-xs leading-snug">{hint}</p>}
      </CardContent>
    </Card>
  )
  return to ? <Link to={to} className="block">{inner}</Link> : inner
}

export function Section({ title, description, actions, children, className }: {
  title?: string; description?: string; actions?: React.ReactNode; children: React.ReactNode; className?: string
}) {
  return (
    <section className={cn('mb-6', className)}>
      {(title || actions) && (
        <div className="mb-3 flex flex-wrap items-end justify-between gap-2">
          <div>
            {title && <h2 className="text-sm font-semibold">{title}</h2>}
            {description && <p className="text-muted-foreground mt-0.5 text-xs">{description}</p>}
          </div>
          {actions}
        </div>
      )}
      {children}
    </section>
  )
}

export function KeyValue({ items, columns = 2 }: { items: Array<{ label: string; value: React.ReactNode }>; columns?: number }) {
  return (
    <dl className={cn('grid gap-x-6 gap-y-3', columns === 1 ? 'grid-cols-1' : columns === 3 ? 'sm:grid-cols-3' : 'sm:grid-cols-2')}>
      {items.map((it, i) => (
        <div key={i} className="min-w-0">
          <dt className="text-muted-foreground text-xs">{it.label}</dt>
          <dd className="mt-0.5 text-sm font-medium break-words">{it.value}</dd>
        </div>
      ))}
    </dl>
  )
}

/** Explains a plan decision inline — used where the UI does something non-obvious on purpose. */
export function SpecNote({ children }: { children: React.ReactNode }) {
  return (
    <p className="border-primary/40 bg-primary/5 text-muted-foreground mt-3 rounded-r border-l-2 px-3 py-2 text-xs leading-relaxed">
      {children}
    </p>
  )
}
