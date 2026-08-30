import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { Link } from 'react-router-dom'
import { api, actions, db } from '@/mocks/api'
import { PageHeader, SpecNote } from '@/components/common/page'
import { StatusBadge, Pill, ConfidenceMeter, TrafficLight } from '@/components/common/indicators'
import { DemoCredentials } from '@/components/common/DemoCredentials'
import { EmptyState } from '@/components/common/states'
import { Card, CardContent } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Slider } from '@/components/ui/slider'
import { Badge } from '@/components/ui/badge'
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { toast } from 'sonner'
import { CATEGORY_LABEL } from '@/lib/format'
import { Search as SearchIcon, Bookmark, Plus } from 'lucide-react'

const SAVED = [
  { id: 'sv1', name: 'ICU nurses · Chennai · fresh availability', filters: 'nurse · ICU · Chennai · confidence > 60%' },
  { id: 'sv2', name: 'Locum anaesthetists · any city', filters: 'doctor · Anaesthesia · Base B' },
  { id: 'sv3', name: 'Dialysis · verified only', filters: 'nurse · Dialysis · verified' },
]

export default function Search() {
  const qc = useQueryClient()
  const [q, setQ] = useState('')
  const [category, setCategory] = useState('all')
  const [base, setBase] = useState('all')
  const [state, setState] = useState('all')
  const [minConfidence, setMinConfidence] = useState([0])
  const [addTo, setAddTo] = useState<string | null>(null)
  const [reqId, setReqId] = useState('')

  const filters = { q: q || undefined, category: category === 'all' ? undefined : category, base: base === 'all' ? undefined : base, state: state === 'all' ? undefined : state }
  const { data } = useQuery({ queryKey: ['candidates', filters], queryFn: () => api.candidates(filters) })
  const rows = data?.filter((c) => c.availabilityConfidence * 100 >= minConfidence[0])

  const add = useMutation({
    mutationFn: () => actions.addToShortlist(reqId, addTo!, 'search'),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['shortlist', reqId] }); setAddTo(null); toast.success('Added to the shortlist, marked as added from search.') },
  })

  const openReqs = db.requisitions.filter((r) => ['open', 'in_fulfilment', 'partially_filled'].includes(r.status))

  return (
    <>
      <PageHeader
        title="Candidate search"
        description="Advanced search on skill, location, experience and status. Whether hand-assembly survives as a recruiter fallback or override on the ranked set is the only manual path is still an open decision — both are built."
      />
      <div className="grid gap-5 lg:grid-cols-[280px_1fr]">
        <aside className="space-y-4">
          <Card><CardContent className="space-y-4 pt-6">
            <div className="space-y-1.5">
              <Label>Free text</Label>
              <div className="relative">
                <SearchIcon className="text-muted-foreground absolute top-1/2 left-2.5 size-3.5 -translate-y-1/2" />
                <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Name, city, specialty" className="pl-8" />
              </div>
            </div>
            <div className="space-y-1.5">
              <Label>Category</Label>
              <Select value={category} onValueChange={setCategory}>
                <SelectTrigger className="w-full"><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Any</SelectItem>
                  <SelectItem value="nurse">Nurse</SelectItem>
                  <SelectItem value="doctor">Doctor</SelectItem>
                  <SelectItem value="allied_health">Allied health</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label>Supply base</Label>
              <Select value={base} onValueChange={setBase}>
                <SelectTrigger className="w-full"><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Either</SelectItem>
                  <SelectItem value="base_a">Base A · permanent</SelectItem>
                  <SelectItem value="base_b">Base B · shift</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label>Verification state</Label>
              <Select value={state} onValueChange={setState}>
                <SelectTrigger className="w-full"><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Any</SelectItem>
                  <SelectItem value="verified">Verified</SelectItem>
                  <SelectItem value="partly_verified">Partly verified</SelectItem>
                  <SelectItem value="verification_pending">Verification pending</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label>Minimum availability confidence — {minConfidence[0]}%</Label>
              <Slider value={minConfidence} onValueChange={setMinConfidence} max={100} step={5} />
            </div>
            <Button variant="outline" size="sm" className="w-full"><Bookmark className="size-3.5" /> Save this search</Button>
          </CardContent></Card>

          <Card><CardContent className="pt-6">
            <p className="mb-3 text-sm font-semibold">Saved searches</p>
            <ul className="space-y-2">
              {SAVED.map((s) => (
                <li key={s.id}>
                  <button className="hover:bg-accent w-full rounded-md border p-2.5 text-left transition-colors">
                    <p className="text-sm font-medium">{s.name}</p>
                    <p className="text-muted-foreground text-xs">{s.filters}</p>
                  </button>
                </li>
              ))}
            </ul>
            <SpecNote>A saved view shares the filter, never rows — the recipient's own data scope still applies.</SpecNote>
          </CardContent></Card>
        </aside>

        <div>
          <div className="mb-3 flex items-center justify-between">
            <p className="text-muted-foreground text-sm">{rows?.length ?? 0} candidates</p>
            <Badge variant="secondary">Verification state is a filter, so an unverifiable candidate is excludable before shortlisting</Badge>
          </div>
          {rows?.length === 0 ? (
            <EmptyState icon={SearchIcon} title="No candidates match" body="Lower the availability threshold, or clear the verification filter." />
          ) : (
            <div className="space-y-2">
              {rows?.slice(0, 20).map((c) => (
                <Card key={c.id}><CardContent className="flex flex-wrap items-center gap-3 py-3.5">
                  <div className="min-w-[170px] flex-1">
                    <Link to={`/candidates/${c.id}`} className="font-medium hover:underline">{c.fullName}</Link>
                    <p className="text-muted-foreground text-xs">{c.city} · {c.experienceYears}y · {Object.values(c.attributes).join(' · ')}</p>
                  </div>
                  <Pill tone="info">{CATEGORY_LABEL[c.category]}</Pill>
                  {c.bases.map((b) => <Pill key={b} tone="muted">{b === 'base_a' ? 'Base A' : 'Base B'}</Pill>)}
                  <TrafficLight outcome={c.credentials[0]?.outcome} />
                  <ConfidenceMeter value={c.availabilityConfidence} lastConfirmed={c.availabilityLastConfirmedAt} compact />
                  <StatusBadge status={c.profileState} />
                  <Button size="sm" variant="outline" onClick={() => setAddTo(c.id)}><Plus className="size-3.5" /> Shortlist</Button>
                </CardContent></Card>
              ))}
            </div>
          )}
        </div>
      </div>

      <Dialog open={!!addTo} onOpenChange={(v) => !v && setAddTo(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Add to a shortlist</DialogTitle>
            <DialogDescription>The entry is marked as added from search, so hand-assembly stays distinguishable from the ranked set.</DialogDescription>
          </DialogHeader>
          <div className="space-y-3">
            <div className="space-y-1.5">
              <Label>Requisition</Label>
              <Select value={reqId} onValueChange={setReqId}>
                <SelectTrigger className="w-full"><SelectValue placeholder="Which requisition?" /></SelectTrigger>
                <SelectContent>
                  {openReqs.map((r) => <SelectItem key={r.id} value={r.id}>{r.reference} — {r.roleTitle}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
            <DemoCredentials
              rows={[{ label: 'Requisition', value: openReqs[0]?.reference ?? 'REQ-2026-000400', hint: 'or any open requisition' }]}
              note="Open the requisition's Shortlist tab afterwards to see the entry, then send it to the client to issue a tokenised link."
            />
          </div>
          <DialogFooter>
            <Button variant="ghost" onClick={() => setAddTo(null)}>Cancel</Button>
            <Button onClick={() => add.mutate()} disabled={!reqId || add.isPending}>Add to shortlist</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  )
}
