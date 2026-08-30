import { useQuery } from '@tanstack/react-query'
import { api } from '@/mocks/api'
import { PageHeader, SpecNote } from '@/components/common/page'
import { Pill } from '@/components/common/indicators'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import { Link } from 'react-router-dom'
import { num, CATEGORY_LABEL } from '@/lib/format'
import { Boxes } from 'lucide-react'

export default function Segments() {
  const { data, isLoading } = useQuery({ queryKey: ['segments'], queryFn: api.segments })
  return (
    <>
      <PageHeader
        title="Talent segments"
        description="Named groups of candidates, defined once and used both here and by the contact schedules — a segment is not defined twice."
        actions={<Button size="sm"><Boxes className="size-3.5" /> New segment</Button>}
      />
      {isLoading ? <Skeleton className="h-48" /> : (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {data?.map((s) => (
            <Card key={s.id}>
              <CardHeader>
                <CardTitle className="text-sm">{s.name}</CardTitle>
                <p className="text-muted-foreground text-xs">{CATEGORY_LABEL[s.category]} · {s.base === 'base_a' ? 'Base A' : 'Base B'}</p>
              </CardHeader>
              <CardContent>
                <p className="text-2xl font-semibold tabular-nums">{num(s.candidateCount)}</p>
                <p className="text-muted-foreground text-xs">candidates · refreshed on read</p>
                <div className="mt-3 flex flex-wrap gap-1.5">
                  <Pill tone="muted">Dynamic</Pill>
                  {s.isEnabled && <Pill tone="info">Cadence live</Pill>}
                </div>
                <Button variant="outline" size="sm" className="mt-3 w-full" asChild><Link to="/admin/cadence">Contact schedule</Link></Button>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
      <SpecNote>
        Segment size is visible before it is used for a bulk action — a cadence over 1,400 candidates is a
        different cost decision from one over 40. Segments respect the reader's data scope.
      </SpecNote>
    </>
  )
}
