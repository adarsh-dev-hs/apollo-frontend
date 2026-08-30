import { useQuery } from '@tanstack/react-query'
import { api } from '@/mocks/api'
import { fmtDateTime } from '@/lib/format'
import { EmptyState } from './states'
import { Skeleton } from '@/components/ui/skeleton'
import { Button } from '@/components/ui/button'
import { Download, History, Bot, User as UserIcon, Link2 } from 'lucide-react'

/** One component, three screens — requisition, candidate, placement. */
export function ActivityTrail({ entityType, entityId }: { entityType: string; entityId: string }) {
  const { data, isLoading } = useQuery({
    queryKey: ['audit', entityType, entityId],
    queryFn: () => api.audit(entityType, entityId),
  })

  if (isLoading)
    return (
      <div className="space-y-3">
        {Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} className="h-12 rounded-md" />)}
      </div>
    )

  if (!data?.length)
    return <EmptyState icon={History} title="Nothing has happened to this record yet" body="Every status change, allocation, decision and configuration change will appear here with who did it." />

  return (
    <div>
      <div className="mb-3 flex justify-end">
        <Button variant="outline" size="sm">
          <Download className="size-3.5" /> Export trail
        </Button>
      </div>
      <ol className="relative space-y-0 border-l pl-5">
        {data.map((a) => {
          const Icon = a.actorType === 'system' ? Bot : a.actorType === 'link' ? Link2 : UserIcon
          return (
            <li key={a.id} className="relative pb-5 last:pb-0">
              <span className="bg-background absolute -left-[27px] flex size-4 items-center justify-center rounded-full ring-4 ring-background">
                <Icon className="text-muted-foreground size-3.5" />
              </span>
              <p className="text-sm leading-snug">{a.summary}</p>
              {a.reason && <p className="text-muted-foreground mt-0.5 text-xs italic">Reason: {a.reason}</p>}
              <p className="text-muted-foreground mt-0.5 text-xs">{fmtDateTime(a.occurredAt)}</p>
            </li>
          )
        })}
      </ol>
    </div>
  )
}
