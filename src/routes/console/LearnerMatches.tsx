import { useQuery } from '@tanstack/react-query'
import { api } from '@/mocks/api'
import { PageHeader, SpecNote } from '@/components/common/page'
import { EmptyState } from '@/components/common/states'
import { Card, CardContent } from '@/components/ui/card'
import { GraduationCap } from 'lucide-react'

export default function LearnerMatches() {
  const { data } = useQuery({ queryKey: ['candidates', {}], queryFn: () => api.candidates({}) })
  const withCerts = data?.filter((c) => c.certifications.length).slice(0, 8) ?? []
  return (
    <>
      <PageHeader
        title="Learner matches"
        description="Learner and certification records arriving from outside, waiting to be matched to a candidate. Nothing here requires the Apollo LMS to exist."
      />
      <EmptyState
        icon={GraduationCap}
        title="No unmatched learner records"
        body="The Apollo LMS is built by another team and has no date yet. The certification field and this matching screen work regardless — the inbound path is the only part that cannot be tested until a sending system exists."
      />
      <Card className="mt-4">
        <CardContent className="pt-6">
          <p className="mb-3 text-sm font-semibold">Certifications recorded so far</p>
          <div className="space-y-2">
            {withCerts.map((c) => (
              <div key={c.id} className="flex flex-wrap items-center justify-between gap-3 rounded-md border p-3">
                <span className="text-sm font-medium">{c.fullName}</span>
                <div className="flex flex-wrap gap-2">
                  {c.certifications.map((ct) => (
                    <span key={ct.id} className="text-muted-foreground text-xs">
                      {ct.name} · {ct.source === 'external' ? 'from an outside system' : 'entered by hand'}
                    </span>
                  ))}
                </div>
              </div>
            ))}
          </div>
          <SpecNote>
            A certification can be added by hand with no outside system connected, and ranking reads it either
            way. An unmatched learner is queued for a person to resolve, never discarded.
          </SpecNote>
        </CardContent>
      </Card>
    </>
  )
}
