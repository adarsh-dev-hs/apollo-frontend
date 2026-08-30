import type { LucideIcon } from 'lucide-react'
import { AlertCircle, Inbox, Lock, RefreshCw } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import { cn } from '@/lib/utils'

/** The five states every screen must have — docs/01-03 §3. */

export function EmptyState({
  icon: Icon = Inbox,
  title,
  body,
  action,
}: {
  icon?: LucideIcon
  title: string
  body: string
  action?: React.ReactNode
}) {
  return (
    <div className="flex flex-col items-center justify-center rounded-lg border border-dashed px-6 py-14 text-center">
      <div className="bg-muted mb-3 flex size-11 items-center justify-center rounded-full">
        <Icon className="text-muted-foreground size-5" />
      </div>
      <p className="font-medium">{title}</p>
      <p className="text-muted-foreground mt-1 max-w-sm text-sm leading-relaxed">{body}</p>
      {action && <div className="mt-4">{action}</div>}
    </div>
  )
}

export function ErrorState({ message, onRetry }: { message: string; onRetry?: () => void }) {
  return (
    <div className="border-destructive/30 bg-destructive/5 flex flex-col items-center justify-center rounded-lg border px-6 py-12 text-center">
      <AlertCircle className="text-destructive mb-3 size-6" />
      <p className="font-medium">Something went wrong</p>
      <p className="text-muted-foreground mt-1 max-w-sm text-sm">{message}</p>
      <p className="text-muted-foreground mt-2 font-mono text-[11px]">correlation 01JD8F2K9QW3</p>
      {onRetry && (
        <Button variant="outline" size="sm" className="mt-4" onClick={onRetry}>
          <RefreshCw className="size-3.5" /> Try again
        </Button>
      )}
    </div>
  )
}

export function NoPermission({ permission }: { permission: string }) {
  return (
    <div className="flex flex-col items-center justify-center rounded-lg border border-dashed px-6 py-14 text-center">
      <Lock className="text-muted-foreground mb-3 size-5" />
      <p className="font-medium">You do not have access to this screen</p>
      <p className="text-muted-foreground mt-1 max-w-md text-sm leading-relaxed">
        This screen needs the <code className="bg-muted rounded px-1 py-0.5 text-xs">{permission}</code>{' '}
        permission. Roles are configuration, not editable here — ask a platform administrator.
      </p>
    </div>
  )
}

export function TableSkeleton({ rows = 6, cols = 5 }: { rows?: number; cols?: number }) {
  return (
    <div className="space-y-2">
      <div className="flex gap-3 border-b pb-2.5">
        {Array.from({ length: cols }).map((_, i) => (
          <Skeleton key={i} className={cn('h-3.5', i === 0 ? 'w-40' : 'w-24')} />
        ))}
      </div>
      {Array.from({ length: rows }).map((_, r) => (
        <div key={r} className="flex gap-3 py-2.5">
          {Array.from({ length: cols }).map((_, i) => (
            <Skeleton key={i} className={cn('h-4', i === 0 ? 'w-40' : 'w-24')} />
          ))}
        </div>
      ))}
    </div>
  )
}

export function CardsSkeleton({ n = 4 }: { n?: number }) {
  return (
    <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
      {Array.from({ length: n }).map((_, i) => (
        <Skeleton key={i} className="h-24 rounded-lg" />
      ))}
    </div>
  )
}
