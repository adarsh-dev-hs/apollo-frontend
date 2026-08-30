import { useMemo, useState } from 'react'
import { cn } from '@/lib/utils'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { TableSkeleton, EmptyState, ErrorState } from './states'
import { Button } from '@/components/ui/button'
import { Inbox, ChevronLeft, ChevronRight, X } from 'lucide-react'
import { useNavigate } from 'react-router-dom'

export interface Column<R> {
  key: string
  header: string
  cell: (row: R) => React.ReactNode
  className?: string
  headClassName?: string
}

const PAGE_SIZE = 25

export function DataTable<R extends { id: string }>({
  rows, columns, loading, error, onRetry, emptyTitle, emptyBody, emptyAction, rowHref, dense, pageSize = PAGE_SIZE,
}: {
  rows?: R[]
  columns: Column<R>[]
  loading?: boolean
  error?: unknown
  onRetry?: () => void
  emptyTitle: string
  emptyBody: string
  emptyAction?: React.ReactNode
  rowHref?: (row: R) => string
  dense?: boolean
  pageSize?: number
}) {
  const navigate = useNavigate()
  const [page, setPage] = useState(0)

  const total = rows?.length ?? 0
  const pages = Math.ceil(total / pageSize)

  // Changing a filter gives you a different list — start reading it from the top,
  // rather than dropping the reader wherever they happened to be paged to.
  const [seenTotal, setSeenTotal] = useState(total)
  if (total !== seenTotal) {
    setSeenTotal(total)
    setPage(0)
  }

  const current = Math.min(page, Math.max(0, pages - 1))

  const visible = useMemo(
    () => (rows ? rows.slice(current * pageSize, current * pageSize + pageSize) : []),
    [rows, current, pageSize],
  )

  if (loading) return <TableSkeleton cols={columns.length} />
  if (error) return <ErrorState message={(error as Error)?.message ?? 'The request did not complete.'} onRetry={onRetry} />
  if (!rows?.length) return <EmptyState icon={Inbox} title={emptyTitle} body={emptyBody} action={emptyAction} />

  return (
    <div className="space-y-3">
      <div className="overflow-x-auto rounded-lg border">
        <Table>
          <TableHeader className="bg-muted/60">
            <TableRow className="hover:bg-transparent">
              {columns.map((c) => (
                <TableHead key={c.key} className={cn('text-xs font-medium whitespace-nowrap', c.headClassName)}>
                  {c.header}
                </TableHead>
              ))}
              {rowHref && <TableHead className="w-8" aria-label="Open" />}
            </TableRow>
          </TableHeader>
          <TableBody>
            {visible.map((r) => {
              const open = rowHref ? () => navigate(rowHref(r)) : undefined
              return (
                <TableRow
                  key={r.id}
                  className={cn('group/row', open && 'hover:bg-accent/40 cursor-pointer', dense && '[&>td]:py-1.5')}
                  onClick={open}
                  tabIndex={open ? 0 : undefined}
                  role={open ? 'link' : undefined}
                  onKeyDown={open ? (e) => { if (e.key === 'Enter') { e.preventDefault(); open() } } : undefined}
                >
                  {columns.map((c) => (
                    <TableCell key={c.key} className={cn('align-middle', c.className)}>
                      {c.cell(r)}
                    </TableCell>
                  ))}
                  {rowHref && (
                    <TableCell className="w-8 pr-3">
                      <ChevronRight className="text-muted-foreground size-4 opacity-0 transition-opacity group-hover/row:opacity-100" />
                    </TableCell>
                  )}
                </TableRow>
              )
            })}
          </TableBody>
        </Table>
      </div>

      {pages > 1 && (
        <div className="flex items-center justify-between gap-3 text-sm">
          <p className="text-muted-foreground text-xs tabular-nums">
            {current * pageSize + 1}–{Math.min(total, (current + 1) * pageSize)} of {total}
          </p>
          <div className="flex items-center gap-1.5">
            <Button variant="outline" size="sm" disabled={current === 0} onClick={() => setPage(current - 1)}>
              <ChevronLeft className="size-3.5" /> Previous
            </Button>
            <span className="text-muted-foreground px-1 text-xs tabular-nums">Page {current + 1} of {pages}</span>
            <Button variant="outline" size="sm" disabled={current >= pages - 1} onClick={() => setPage(current + 1)}>
              Next <ChevronRight className="size-3.5" />
            </Button>
          </div>
        </div>
      )}
    </div>
  )
}

/**
 * Row of filter controls. Pass `onClear` and the bar tells the reader how many
 * filters are narrowing the list, and gives them one click to undo all of it.
 */
export function FilterBar({
  children, activeCount = 0, onClear, resultCount, resultNoun = 'result',
}: {
  children: React.ReactNode
  activeCount?: number
  onClear?: () => void
  resultCount?: number
  resultNoun?: string
}) {
  return (
    <div className="mb-3 flex flex-wrap items-center gap-2">
      {children}
      <div className="ml-auto flex items-center gap-2">
        {onClear && activeCount > 0 && (
          <Button variant="ghost" size="sm" onClick={onClear} className="text-muted-foreground hover:text-foreground h-8">
            <X className="size-3.5" /> Clear {activeCount} filter{activeCount > 1 ? 's' : ''}
          </Button>
        )}
        {resultCount !== undefined && (
          <span className="text-muted-foreground text-xs tabular-nums">
            {resultCount} {resultNoun}{resultCount === 1 ? '' : 's'}
          </span>
        )}
      </div>
    </div>
  )
}
