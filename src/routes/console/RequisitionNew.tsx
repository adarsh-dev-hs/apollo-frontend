import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { api, actions, db } from '@/mocks/api'
import { PageHeader, SpecNote } from '@/components/common/page'
import { DemoCredentials } from '@/components/common/DemoCredentials'
import { Pill } from '@/components/common/indicators'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { toast } from 'sonner'
import { CATEGORY_LABEL, titleCase } from '@/lib/format'
import type { CandidateCategory, ServiceLine } from '@/types'
import { AlertCircle, Mic } from 'lucide-react'

const ATTRS: Record<CandidateCategory, string[]> = {
  nurse: ['specialty', 'acuity'],
  doctor: ['specialty', 'case_mix', 'grade'],
  allied_health: ['discipline', 'equipment', 'technique'],
}

const OPTIONS: Record<string, string[]> = {
  specialty: ['ICU', 'NICU', 'Cardiac', 'Dialysis', 'Emergency', 'Oncology', 'General'],
  acuity: ['Level 1', 'Level 2', 'Level 3'],
  case_mix: ['Elective', 'Emergency', 'Mixed'],
  grade: ['Registrar', 'Consultant', 'Senior Consultant'],
  discipline: ['Physiotherapy', 'Radiography', 'Laboratory', 'Respiratory'],
  equipment: ['Ventilator', 'CT', 'MRI', 'Dialysis machine', 'Ultrasound'],
  technique: ['Advanced', 'Intermediate', 'Basic'],
}

export default function RequisitionNew() {
  const nav = useNavigate()
  const qc = useQueryClient()
  const { data: clients } = useQuery({ queryKey: ['clients'], queryFn: api.clients })

  const [clientId, setClientId] = useState('')
  const [locationId, setLocationId] = useState('')
  const [departmentId, setDepartmentId] = useState('')
  const [serviceLine, setServiceLine] = useState<ServiceLine>('permanent')
  const [category, setCategory] = useState<CandidateCategory>('nurse')
  const [roleTitle, setRoleTitle] = useState('')
  const [positions, setPositions] = useState('2')
  const [rateReference, setRateReference] = useState('')
  const [attributes, setAttributes] = useState<Record<string, string>>({})
  const [err, setErr] = useState<string | null>(null)

  const client = clients?.find((c) => c.id === clientId)
  const locs = db.locations.filter((l) => l.clientId === clientId)
  const deps = db.departments.filter((d) => d.locationId === locationId)
  const isHomeCare = client?.careSetting === 'home_healthcare'

  const missing = [
    !clientId && 'client',
    !locationId && 'site',
    !roleTitle && 'role',
    !rateReference && 'rate reference',
    ...ATTRS[category].filter((a) => !attributes[a]).map((a) => a.replace(/_/g, ' ')),
  ].filter(Boolean) as string[]

  const create = useMutation({
    mutationFn: () => actions.createRequisition({
      clientId, locationId, departmentId: departmentId || undefined, serviceLine, category,
      roleTitle, positionsRequested: Number(positions), rateReference, attributes, sourceChannel: 'verbal',
    }),
    onSuccess: (r) => {
      qc.invalidateQueries({ queryKey: ['board'] }); qc.invalidateQueries({ queryKey: ['requisitions'] })
      toast.success(`Created ${r.reference}`, { description: 'Recorded as verbal capture, with you as the capturing recruiter.' })
      nav(`/requisitions/${r.id}`)
    },
    onError: (e) => setErr((e as Error).message),
  })

  return (
    <>
      <PageHeader
        breadcrumb={[{ label: 'Demand', to: '/board' }, { label: 'New requisition' }]}
        title="New requisition"
        badge={<Pill tone="info"><Mic className="size-3" /> Verbal capture</Pill>}
        description="The manual creation path, and the entry point for verbal capture. With 15 of 22 recruiters sitting inside hospitals, a requirement told to someone on the ward is a normal path — not an edge case."
      />
      <div className="grid gap-5 lg:grid-cols-[1fr_320px]">
        <div className="space-y-5">
          <Card>
            <CardHeader><CardTitle className="text-sm">Client and site</CardTitle></CardHeader>
            <CardContent className="space-y-4">
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <Label>Client <span className="text-destructive">*</span></Label>
                  <Select value={clientId} onValueChange={(v) => { setClientId(v); setLocationId(''); setDepartmentId('') }}>
                    <SelectTrigger className="w-full"><SelectValue placeholder="Pick a client" /></SelectTrigger>
                    <SelectContent>{clients?.filter((c) => c.status === 'active').map((c) => <SelectItem key={c.id} value={c.id}>{c.tradingName}</SelectItem>)}</SelectContent>
                  </Select>
                </div>
                <div className="space-y-1.5">
                  <Label>Site <span className="text-destructive">*</span></Label>
                  <Select value={locationId} onValueChange={setLocationId} disabled={!clientId}>
                    <SelectTrigger className="w-full"><SelectValue placeholder={clientId ? 'Pick a site' : 'Pick a client first'} /></SelectTrigger>
                    <SelectContent>{locs.map((l) => <SelectItem key={l.id} value={l.id}>{l.name}</SelectItem>)}</SelectContent>
                  </Select>
                </div>
              </div>
              <div className="space-y-1.5">
                <Label>Department {isHomeCare && <span className="text-muted-foreground font-normal">— not applicable in home healthcare</span>}</Label>
                <Select value={departmentId} onValueChange={setDepartmentId} disabled={!locationId || isHomeCare}>
                  <SelectTrigger className="w-full"><SelectValue placeholder={isHomeCare ? 'Home healthcare sites have no departments' : 'Optional'} /></SelectTrigger>
                  <SelectContent>{deps.map((d) => <SelectItem key={d.id} value={d.id}>{d.name}</SelectItem>)}</SelectContent>
                </Select>
              </div>
              {client && (
                <div className="flex flex-wrap gap-2">
                  <Pill tone="info">Care setting: {titleCase(client.careSetting)}</Pill>
                  {client.serviceLines.map((l) => <Pill key={l} tone="muted">{titleCase(l)} permitted</Pill>)}
                </div>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader><CardTitle className="text-sm">What is needed</CardTitle></CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <Label>Service line</Label>
                <RadioGroup value={serviceLine} onValueChange={(v) => setServiceLine(v as ServiceLine)} className="flex gap-4">
                  {(['permanent', 'contractual'] as const).map((l) => (
                    <label key={l} className="flex cursor-pointer items-center gap-2 text-sm">
                      <RadioGroupItem value={l} disabled={!!client && !client.serviceLines.includes(l)} /> {titleCase(l)}
                    </label>
                  ))}
                </RadioGroup>
                <p className="text-muted-foreground text-xs">Service line selection is constrained by what the client's contract covers.</p>
              </div>
              <div className="space-y-2">
                <Label>Candidate category</Label>
                <RadioGroup value={category} onValueChange={(v) => { setCategory(v as CandidateCategory); setAttributes({}) }} className="flex flex-wrap gap-4">
                  {(['nurse', 'doctor', 'allied_health'] as const).map((c) => (
                    <label key={c} className="flex cursor-pointer items-center gap-2 text-sm"><RadioGroupItem value={c} /> {CATEGORY_LABEL[c]}</label>
                  ))}
                </RadioGroup>
                <p className="text-muted-foreground text-xs">Selecting a category swaps the attribute field set below.</p>
              </div>
              <div className="grid gap-4 sm:grid-cols-3">
                <div className="space-y-1.5 sm:col-span-2">
                  <Label>Role <span className="text-destructive">*</span></Label>
                  <Input value={roleTitle} onChange={(e) => setRoleTitle(e.target.value)} placeholder="e.g. ICU Nurse" />
                </div>
                <div className="space-y-1.5">
                  <Label>Positions <span className="text-destructive">*</span></Label>
                  <Input type="number" min={1} value={positions} onChange={(e) => setPositions(e.target.value)} />
                </div>
              </div>
              <div className="space-y-1.5">
                <Label>Rate reference <span className="text-destructive">*</span></Label>
                <Input value={rateReference} onChange={(e) => setRateReference(e.target.value)} placeholder="e.g. ICU Nurse · Greams Road" />
                <p className="text-muted-foreground text-xs">A rate reference with no matching rate card line is flagged on the board, never blocked.</p>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="text-sm">{CATEGORY_LABEL[category]} attributes</CardTitle>
              <p className="text-muted-foreground text-xs">One definition, owned by the candidate module and consumed here — so the requisition side and the candidate side cannot drift apart.</p>
            </CardHeader>
            <CardContent>
              <div className="grid gap-4 sm:grid-cols-3">
                {ATTRS[category].map((a) => (
                  <div key={a} className="space-y-1.5">
                    <Label>{titleCase(a)}</Label>
                    <Select value={attributes[a] ?? ''} onValueChange={(v) => setAttributes((p) => ({ ...p, [a]: v }))}>
                      <SelectTrigger className="w-full"><SelectValue placeholder="Select" /></SelectTrigger>
                      <SelectContent>{OPTIONS[a]?.map((o) => <SelectItem key={o} value={o}>{o}</SelectItem>)}</SelectContent>
                    </Select>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>

          {err && <Alert variant="destructive"><AlertCircle className="size-4" /><AlertDescription>{err}</AlertDescription></Alert>}

          <div className="flex gap-2">
            <Button onClick={() => create.mutate()} disabled={!clientId || !locationId || create.isPending}>
              {create.isPending ? 'Creating…' : 'Create requisition'}
            </Button>
            <Button variant="ghost" onClick={() => nav('/board')}>Cancel</Button>
          </div>
        </div>

        <aside className="space-y-4">
          <Card>
            <CardHeader><CardTitle className="text-sm">Completeness</CardTitle></CardHeader>
            <CardContent>
              <p className="text-3xl font-semibold tabular-nums">{Math.max(0, Math.round((1 - missing.length / 8) * 100))}%</p>
              {missing.length ? (
                <>
                  <p className="text-muted-foreground mt-2 text-xs">Still missing, named individually:</p>
                  <ul className="mt-1.5 space-y-1">
                    {missing.map((m) => <li key={m} className="text-[var(--warning)] text-xs">· {m}</li>)}
                  </ul>
                </>
              ) : <p className="mt-2 text-xs text-[var(--success)]">Complete — this will publish straight to open.</p>}
              <SpecNote>
                Each missing field is named individually rather than returned as an aggregate score, because the
                follow-up message has to say what is actually needed.
              </SpecNote>
            </CardContent>
          </Card>

          <DemoCredentials
            title="Suggested values"
            rows={[
              { label: 'Client', value: 'Apollo Chennai' },
              { label: 'Site', value: 'Greams Road' },
              { label: 'Role', value: 'ICU Nurse' },
              { label: 'Positions', value: '3' },
              { label: 'Rate reference', value: 'ICU Nurse · Greams Road' },
              { label: 'Specialty', value: 'ICU' },
              { label: 'Acuity', value: 'Level 3' },
            ]}
            note="Leave the rate reference blank to see the incomplete path — the requisition is created but held out of matching until the missing field arrives, and the client is chased on the channel it came in on."
          />
        </aside>
      </div>
    </>
  )
}
