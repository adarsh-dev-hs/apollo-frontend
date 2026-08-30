/* Deterministic mock dataset. Everything the UI renders comes from here. */
import type * as T from '@/types'

/* ---------- deterministic pseudo-random ---------- */
let _s = 20260822
const rnd = () => { _s = (_s * 1664525 + 1013904223) % 4294967296; return _s / 4294967296 }
const pick = <X,>(a: readonly X[]) => a[Math.floor(rnd() * a.length)]
const int = (min: number, max: number) => min + Math.floor(rnd() * (max - min + 1))
const chance = (p: number) => rnd() < p

export const TODAY = new Date('2026-08-22T09:30:00+05:30')
const day = 86400000
export const iso = (offsetDays: number, hour = 10, min = 0) => {
  const d = new Date(TODAY.getTime() + offsetDays * day)
  d.setHours(hour, min, 0, 0)
  return d.toISOString()
}
export const dateOnly = (offsetDays: number) =>
  new Date(TODAY.getTime() + offsetDays * day).toISOString().slice(0, 10)

/* ---------- users ---------- */
const USER_SEED: Array<[string, string, T.RoleCode[], boolean]> = [
  ['Priya Nair', 'priya.nair', ['fulfilment_lead'], false],
  ['Shallu Kakkar', 'shallu.kakkar', ['fulfilment_lead', 'leadership'], false],
  ['Suman Reddy', 'suman.reddy', ['bd', 'leadership'], false],
  ['Abednego Peter', 'abednego.peter', ['verification', 'leadership'], false],
  ['Tamajit Mukherjee', 'tamajit.m', ['platform_admin'], false],
  ['Rakesh Iyer', 'rakesh.iyer', ['recruiter'], true],
  ['Meera Krishnan', 'meera.k', ['recruiter'], true],
  ['Vikram Sethi', 'vikram.sethi', ['recruiter'], false],
  ['Ananya Ghosh', 'ananya.ghosh', ['recruiter'], true],
  ['Farhan Qureshi', 'farhan.q', ['recruiter'], false],
  ['Deepa Menon', 'deepa.menon', ['verification'], false],
  ['Karthik Raman', 'karthik.r', ['verification'], false],
  ['Nisha Bhatt', 'nisha.bhatt', ['finance'], false],
  ['Arun Prakash', 'arun.prakash', ['finance'], false],
  ['Sanjana Rao', 'sanjana.rao', ['bd'], false],
]

export const users: T.User[] = USER_SEED.map(([fullName, handle, roles, resident], i) => ({
  id: `usr-${String(i + 1).padStart(3, '0')}`,
  fullName,
  email: `${handle}@apollogwd.in`,
  roles,
  siteIds: [],
  status: 'active',
  lastLoginAt: iso(-int(0, 3), int(8, 18), int(0, 59)),
  isSiteResident: resident,
}))

export const ME = users[0]

/* ---------- clients, locations, departments ---------- */
const CLIENT_SEED: Array<[string, string, T.CareSetting, T.ServiceLine[], string, string]> = [
  ['Apollo Hospitals Enterprise Ltd', 'Apollo Chennai', 'hospital', ['permanent', 'contractual'], 'Chennai', 'Tamil Nadu'],
  ['Apollo Health City Hyderabad', 'Apollo Hyderabad', 'hospital', ['permanent', 'contractual'], 'Hyderabad', 'Telangana'],
  ['Fortis Healthcare Ltd', 'Fortis Bangalore', 'hospital', ['contractual'], 'Bengaluru', 'Karnataka'],
  ['Max Super Speciality Hospital', 'Max Saket', 'hospital', ['permanent'], 'New Delhi', 'Delhi'],
  ['Manipal Hospitals Pvt Ltd', 'Manipal Whitefield', 'hospital', ['permanent', 'contractual'], 'Bengaluru', 'Karnataka'],
  ['Portea Medical Home Care', 'Portea Home Care', 'home_healthcare', ['contractual'], 'Bengaluru', 'Karnataka'],
  ['Apollo HomeCare Chennai', 'Apollo HomeCare', 'home_healthcare', ['contractual'], 'Chennai', 'Tamil Nadu'],
  ['Rainbow Children Hospital', 'Rainbow Hyderabad', 'hospital', ['permanent'], 'Hyderabad', 'Telangana'],
]

export const clients: T.Client[] = CLIENT_SEED.map(([legalName, tradingName, careSetting, serviceLines, city, state], i) => ({
  id: `cli-${String(i + 1).padStart(3, '0')}`,
  legalName,
  tradingName,
  gstNumber: `${int(10, 36)}AABCA${int(1000, 9999)}L1Z${int(1, 9)}`,
  billingAddress: `${int(1, 90)} ${pick(['Greams Road', 'Jubilee Hills', 'Bannerghatta Road', 'Saket', 'Whitefield'])}, ${city}, ${state}`,
  careSetting,
  serviceLines,
  status: i === 7 ? 'suspended' : 'active',
  ownerUserId: pick(['usr-003', 'usr-015']),
  createdAt: iso(-int(200, 700)),
}))

const SITE_NAMES: Record<string, string[]> = {
  'cli-001': ['Greams Road', 'Vanagaram', 'OMR Perungudi'],
  'cli-002': ['Jubilee Hills', 'Secunderabad'],
  'cli-003': ['Bannerghatta Road', 'Cunningham Road'],
  'cli-004': ['Saket', 'Patparganj'],
  'cli-005': ['Whitefield', 'Old Airport Road'],
  'cli-006': ['Bengaluru Central Ops'],
  'cli-007': ['Chennai Home Care Ops'],
  'cli-008': ['Banjara Hills'],
}

export const locations: T.Location[] = clients.flatMap((c) =>
  (SITE_NAMES[c.id] ?? ['Main']).map((name, j) => ({
    id: `loc-${c.id.slice(4)}-${j + 1}`,
    clientId: c.id,
    name: `${c.tradingName} — ${name}`,
    city: CLIENT_SEED[Number(c.id.slice(4)) - 1][4],
    state: CLIENT_SEED[Number(c.id.slice(4)) - 1][5],
    careSetting: c.careSetting,
    isActive: true,
  })),
)

const DEPT_NAMES = ['ICU', 'NICU', 'Emergency', 'Cardiology', 'Oncology', 'General Ward', 'Dialysis', 'Operation Theatre']
export const departments: T.Department[] = locations.flatMap((l) =>
  l.careSetting === 'home_healthcare'
    ? []
    : DEPT_NAMES.slice(0, int(4, 7)).map((n, j) => ({
        id: `dep-${l.id.slice(4)}-${j + 1}`,
        locationId: l.id,
        name: n,
        isActive: true,
      })),
)

/* ---------- client contacts, senders, rate cards, contracts ---------- */
const CONTACT_NAMES = ['Ravi Subramanian', 'Latha Venkatesh', 'Ajay Kulkarni', 'Sneha Pillai', 'Mohit Bansal', 'Rekha Nambiar', 'Imran Shaikh', 'Divya Chandran']

export const clientContacts: T.ClientContact[] = clients.flatMap((c, i) => {
  const locs = locations.filter((l) => l.clientId === c.id)
  return locs.slice(0, 2).map((l, j) => ({
    id: `ctc-${c.id.slice(4)}-${j + 1}`,
    clientId: c.id,
    locationId: l.id,
    fullName: CONTACT_NAMES[(i + j) % CONTACT_NAMES.length],
    roleTitle: pick(['Nursing Superintendent', 'HR Manager', 'Head of Talent', 'Ward Manager', 'Finance Controller']),
    email: `${CONTACT_NAMES[(i + j) % CONTACT_NAMES.length].toLowerCase().replace(/\s+/g, '.')}@${c.tradingName.toLowerCase().replace(/[^a-z]/g, '')}.in`,
    whatsapp: `+9198${int(10000000, 99999999)}`,
    linkTypes:
      j === 0
        ? (['shortlist_response', 'day_30_check_in', 'day_60_check_in', 'day_90_retention'] as T.LinkTypeCode[])
        : (['timesheet_approval'] as T.LinkTypeCode[]),
    isActive: true,
  }))
})

export const senderIdentities: T.SenderIdentity[] = clients.flatMap((c, i) => [
  { id: `snd-${i}-1`, clientId: c.id, identityType: 'email', identityValue: `staffing@${c.tradingName.toLowerCase().replace(/[^a-z]/g, '')}.in`, isActive: true },
  { id: `snd-${i}-2`, clientId: c.id, identityType: 'whatsapp', identityValue: `+9180${int(10000000, 99999999)}`, isActive: true },
  ...(i < 2 ? [{ id: `snd-${i}-3`, clientId: c.id, identityType: 'hrms_tenant' as const, identityValue: `apollo-hrms-${i + 1}`, isActive: true }] : []),
])

const ROLES_BY_CAT: Record<T.CandidateCategory, string[]> = {
  nurse: ['Staff Nurse', 'ICU Nurse', 'NICU Nurse', 'Dialysis Nurse', 'Scrub Nurse', 'Home Care Nurse'],
  doctor: ['Duty Medical Officer', 'Consultant Physician', 'Locum Anaesthetist', 'Registrar — Emergency'],
  allied_health: ['Physiotherapist', 'Radiographer', 'Lab Technician', 'Respiratory Therapist'],
}

export const rateCardLines: T.RateCardLine[] = clients.flatMap((c) =>
  (Object.keys(ROLES_BY_CAT) as T.CandidateCategory[]).flatMap((cat) =>
    ROLES_BY_CAT[cat].slice(0, 3).map((role, k) => {
      const base = cat === 'doctor' ? int(3200, 6500) : cat === 'nurse' ? int(1100, 2200) : int(1300, 2400)
      return {
        id: `rcl-${c.id.slice(4)}-${cat}-${k}`,
        clientId: c.id,
        roleCode: role,
        category: cat,
        agreedRate: base,
        baselineRate: Math.round(base * (0.92 + rnd() * 0.16)),
        rateUnit: 'per_shift' as const,
        effectiveFrom: dateOnly(-int(60, 400)),
      }
    }),
  ),
)

export const contracts: T.Contract[] = clients.map((c, i) => {
  const start = -int(120, 500)
  const endsIn = int(-20, 260)
  const fee = 5 + Math.round(rnd() * 10) / 10
  return {
    id: `con-${String(i + 1).padStart(3, '0')}`,
    reference: `CON-2026-${String(100 + i)}`,
    clientId: c.id,
    status: endsIn < 0 ? 'expired' : 'active',
    currentVersion: i % 3 === 0 ? 2 : 1,
    serviceLines: c.serviceLines,
    startsOn: dateOnly(start),
    endsOn: dateOnly(endsIn),
    value: int(40, 400) * 100000,
    permanentFeePct: Number(fee.toFixed(1)),
    guaranteePeriodDays: 90,
    paymentTermsDays: pick([30, 45, 60]),
    signedDocument: `${c.tradingName} MSA signed.pdf`,
    versions:
      i % 3 === 0
        ? [
            { version: 1, effectiveFrom: dateOnly(start), permanentFeePct: 5, guaranteePeriodDays: 90, paymentTermsDays: 45, value: int(30, 200) * 100000, changedBy: 'Suman Reddy', changedAt: iso(start), changedTerms: [] },
            { version: 2, effectiveFrom: dateOnly(start + 200), permanentFeePct: Number(fee.toFixed(1)), guaranteePeriodDays: 90, paymentTermsDays: 45, value: int(40, 400) * 100000, changedBy: 'Suman Reddy', changedAt: iso(start + 200), changedTerms: ['permanentFeePct', 'value'] },
          ]
        : [{ version: 1, effectiveFrom: dateOnly(start), permanentFeePct: Number(fee.toFixed(1)), guaranteePeriodDays: 90, paymentTermsDays: 45, value: int(40, 400) * 100000, changedBy: 'Suman Reddy', changedAt: iso(start), changedTerms: [] }],
  }
})

export const windowConfigs: T.ClientWindowConfig[] = clients.map((c, i) => ({
  clientId: c.id,
  retentionConfirmationDays: i % 3 === 0 ? null : pick([7, 10, 14, 21]),
  timesheetApprovalDays: i % 4 === 0 ? null : pick([5, 7, 10]),
  requisitionFollowupDays: i % 2 === 0 ? null : pick([2, 3, 5]),
}))

/* ---------- candidates ---------- */
const FIRST = ['Anitha', 'Lakshmi', 'Sunita', 'Rajesh', 'Kavitha', 'Prakash', 'Neha', 'Sandeep', 'Jyothi', 'Vinod', 'Shalini', 'Manoj', 'Preeti', 'Ramesh', 'Swathi', 'Aravind', 'Deepika', 'Suresh', 'Bhavana', 'Naveen', 'Reshma', 'Ganesh', 'Pooja', 'Vijay', 'Sarita', 'Harish', 'Anjali', 'Kiran', 'Meenakshi', 'Sathish', 'Rukmini', 'Aditya', 'Sushma', 'Nitin', 'Chitra', 'Balaji', 'Nandini', 'Praveen', 'Geetha', 'Mahesh']
const LAST = ['Menon', 'Rao', 'Sharma', 'Iyer', 'Nair', 'Reddy', 'Pillai', 'Das', 'Kulkarni', 'Joshi', 'Patel', 'Krishnan', 'Bhat', 'Verma', 'Naidu', 'Chatterjee', 'Shetty', 'Gowda', 'Mishra', 'Kapoor']
const CITIES: Array<[string, string]> = [['Chennai', 'Tamil Nadu'], ['Hyderabad', 'Telangana'], ['Bengaluru', 'Karnataka'], ['New Delhi', 'Delhi'], ['Coimbatore', 'Tamil Nadu'], ['Kochi', 'Kerala'], ['Vijayawada', 'Andhra Pradesh']]

const NURSE_SPECIALTY = ['ICU', 'NICU', 'Cardiac', 'Dialysis', 'Emergency', 'Oncology', 'General']
const ACUITY = ['Level 1', 'Level 2', 'Level 3']
const DOCTOR_SPECIALTY = ['Anaesthesia', 'Internal Medicine', 'Emergency Medicine', 'Paediatrics', 'Cardiology']
const CASE_MIX = ['Elective', 'Emergency', 'Mixed']
const GRADE = ['Registrar', 'Consultant', 'Senior Consultant']
const DISCIPLINE = ['Physiotherapy', 'Radiography', 'Laboratory', 'Respiratory']
const EQUIPMENT = ['Ventilator', 'CT', 'MRI', 'Dialysis machine', 'Ultrasound']
const TECHNIQUE = ['Advanced', 'Intermediate', 'Basic']

const COUNCILS: Record<T.CandidateCategory, string[]> = {
  nurse: ['Tamil Nadu Nurses & Midwives Council', 'Karnataka State Nursing Council', 'Indian Nursing Council'],
  doctor: ['National Medical Commission', 'Tamil Nadu Medical Council', 'Telangana Medical Council'],
  allied_health: ['Indian Association of Physiotherapists', 'Allied & Healthcare Professions Council'],
}

function attrsFor(cat: T.CandidateCategory): Record<string, string> {
  if (cat === 'nurse') return { specialty: pick(NURSE_SPECIALTY), acuity: pick(ACUITY) }
  if (cat === 'doctor') return { specialty: pick(DOCTOR_SPECIALTY), case_mix: pick(CASE_MIX), grade: pick(GRADE) }
  return { discipline: pick(DISCIPLINE), equipment: pick(EQUIPMENT), technique: pick(TECHNIQUE) }
}

export const candidates: T.Candidate[] = Array.from({ length: 48 }, (_, i) => {
  const cat: T.CandidateCategory = i < 30 ? 'nurse' : i < 40 ? 'doctor' : 'allied_health'
  const [city, state] = pick(CITIES)
  const fullName = `${FIRST[i % FIRST.length]} ${pick(LAST)}`
  const bases: T.SupplyBase[] = chance(0.15) ? ['base_a', 'base_b'] : [chance(0.45) ? 'base_a' : 'base_b']
  const confidence = Number(rnd().toFixed(2))
  const lastConfirmed = confidence > 0.2 ? iso(-Math.round((1 - confidence) * 45)) : undefined
  const profileState: T.Candidate['profileState'] = chance(0.55)
    ? 'verified'
    : chance(0.5)
      ? 'verification_pending'
      : chance(0.5)
        ? 'partly_verified'
        : chance(0.5)
          ? 'profile_complete'
          : 'failed'
  const source: T.Candidate['source'] = chance(0.45) ? 'migration' : chance(0.7) ? 'app' : 'ops'
  const creds: T.Credential[] = [
    {
      id: `crd-${i}-1`,
      candidateId: `cnd-${String(i + 1).padStart(3, '0')}`,
      credentialType: 'Council registration',
      issuer: pick(COUNCILS[cat]),
      registrationNumber: `${cat === 'nurse' ? 'TN' : cat === 'doctor' ? 'NMC' : 'AH'}-${int(100000, 999999)}`,
      validFrom: dateOnly(-int(400, 1600)),
      validTo: dateOnly(int(-30, 900)),
      verificationMethod: chance(0.6) ? 'api' : 'manual',
      state: profileState === 'verified' ? 'verified' : chance(0.4) ? 'checking' : chance(0.5) ? 'submitted' : 'flagged',
      outcome: profileState === 'verified' ? 'green' : chance(0.3) ? 'amber' : undefined,
    },
    {
      id: `crd-${i}-2`,
      candidateId: `cnd-${String(i + 1).padStart(3, '0')}`,
      credentialType: 'Qualification',
      issuer: pick(['Dr MGR Medical University', 'RGUHS Bengaluru', 'Osmania University', 'KUHS Kerala']),
      registrationNumber: `DEG-${int(10000, 99999)}`,
      validFrom: dateOnly(-int(1200, 3000)),
      validTo: dateOnly(int(500, 3000)),
      verificationMethod: 'document_only',
      state: chance(0.7) ? 'verified' : 'submitted',
      outcome: chance(0.7) ? 'green' : undefined,
    },
  ]
  return {
    id: `cnd-${String(i + 1).padStart(3, '0')}`,
    reference: `CAN-${20000 + i}`,
    fullName,
    category: cat,
    phone: `+9199${int(10000000, 99999999)}`,
    email: `${fullName.toLowerCase().replace(/\s+/g, '.')}@gmail.com`,
    city,
    state,
    experienceYears: int(1, 18),
    bases,
    profileState,
    availabilityConfidence: confidence,
    availabilityLastConfirmedAt: lastConfirmed,
    availabilityPayload: bases.includes('base_a') ? `${pick([15, 30, 60, 90])}-day notice period` : `${pick(['Mornings', 'Nights', 'Any shift'])} · within ${int(5, 25)} km`,
    clinicalRating: null,
    isRetainedPool: profileState === 'failed',
    source,
    consentBasis: source === 'migration' ? 'migrated_unverified' : source === 'app' ? 'app' : 'ops',
    attributes: attrsFor(cat),
    credentials: creds,
    documents: [
      { id: `doc-${i}-1`, candidateId: `cnd-${String(i + 1).padStart(3, '0')}`, documentType: 'Registration certificate', fileName: 'council-registration.pdf', reviewState: chance(0.7) ? 'accepted' : 'pending', uploadedAt: iso(-int(2, 60)), extracted: { 'Registration no.': { value: creds[0].registrationNumber, confidence: 0.97 }, Council: { value: creds[0].issuer, confidence: chance(0.5) ? 0.62 : 0.94 }, 'Valid to': { value: creds[0].validTo, confidence: 0.88 } } },
      { id: `doc-${i}-2`, candidateId: `cnd-${String(i + 1).padStart(3, '0')}`, documentType: 'Aadhaar', fileName: 'aadhaar-front.jpg', reviewState: chance(0.8) ? 'accepted' : 'rejected', rejectionReason: chance(0.8) ? undefined : 'Image too blurred to read the number', uploadedAt: iso(-int(2, 60)) },
    ],
    certifications: chance(0.4) ? [{ id: `cer-${i}`, candidateId: `cnd-${String(i + 1).padStart(3, '0')}`, name: pick(['BLS Provider', 'ACLS', 'Infection Control', 'Neonatal Resuscitation']), provider: 'Apollo LMS', completedOn: dateOnly(-int(30, 500)), source: chance(0.5) ? 'external' : 'manual' }] : [],
    createdAt: iso(-int(10, 800)),
    avatarTone: i % 6,
  }
})

/* ---------- requisitions ---------- */
const STATUSES: T.RequisitionStatus[] = ['incomplete', 'awaiting_client', 'open', 'in_fulfilment', 'in_fulfilment', 'in_fulfilment', 'on_hold', 'partially_filled', 'filled', 'closed']

export const requisitions: T.Requisition[] = Array.from({ length: 26 }, (_, i) => {
  const client = clients[i % clients.length]
  const locs = locations.filter((l) => l.clientId === client.id)
  const loc = pick(locs)
  const deps = departments.filter((d) => d.locationId === loc.id)
  const cat: T.CandidateCategory = i % 7 === 0 ? 'allied_health' : i % 3 === 0 ? 'doctor' : 'nurse'
  const serviceLine: T.ServiceLine = client.serviceLines.includes('contractual') && chance(0.55) ? 'contractual' : client.serviceLines[0]
  const status = STATUSES[i % STATUSES.length]
  const requested = int(1, 6)
  const filled = status === 'filled' ? requested : status === 'partially_filled' ? int(1, Math.max(1, requested - 1)) : 0
  const channel: T.Channel = pick(['email', 'whatsapp_text', 'spreadsheet', 'whatsapp_voice', 'hrms', 'verbal'])
  const created = -int(1, 55)
  const complete = status === 'incomplete' || status === 'awaiting_client' ? undefined : iso(created + 1)
  const held = status === 'on_hold' ? int(2, 9) : chance(0.25) ? int(1, 4) : 0
  const missing = status === 'incomplete' ? ['acuity', 'shift pattern'] : status === 'awaiting_client' ? ['rate reference'] : []
  const owner = status === 'incomplete' ? undefined : pick(['usr-006', 'usr-007', 'usr-008', 'usr-009', 'usr-010'])
  const allocated = status === 'in_fulfilment' || status === 'partially_filled' || status === 'filled' ? [pick(['usr-006', 'usr-007', 'usr-008']), ...(chance(0.3) ? [pick(['usr-009', 'usr-010'])] : [])] : chance(0.3) ? [pick(['usr-006', 'usr-007'])] : []

  const transitions: T.StatusTransition[] = [
    { id: `st-${i}-1`, from: null, to: 'incomplete', actor: channel === 'verbal' ? 'Rakesh Iyer' : 'Apollo platform', occurredAt: iso(created) },
  ]
  if (complete) transitions.push({ id: `st-${i}-2`, from: 'incomplete', to: 'complete', actor: 'Apollo platform', occurredAt: complete })
  if (['open', 'in_fulfilment', 'on_hold', 'partially_filled', 'filled', 'closed'].includes(status))
    transitions.push({ id: `st-${i}-3`, from: 'complete', to: 'open', actor: 'Priya Nair', occurredAt: iso(created + 2) })
  if (['in_fulfilment', 'on_hold', 'partially_filled', 'filled', 'closed'].includes(status))
    transitions.push({ id: `st-${i}-4`, from: 'open', to: 'in_fulfilment', actor: 'Priya Nair', occurredAt: iso(created + 3) })
  if (status === 'on_hold') transitions.push({ id: `st-${i}-5`, from: 'in_fulfilment', to: 'on_hold', reason: 'Client budget review', actor: 'Priya Nair', occurredAt: iso(created + 6) })
  if (status === 'closed') transitions.push({ id: `st-${i}-6`, from: 'in_fulfilment', to: 'closed', reason: 'Filled by client directly', actor: 'Priya Nair', occurredAt: iso(created + 12) })

  return {
    id: `req-${String(i + 1).padStart(3, '0')}`,
    reference: `REQ-2026-${String(400 + i * 7).padStart(6, '0')}`,
    clientId: client.id,
    locationId: loc.id,
    departmentId: deps.length ? pick(deps).id : undefined,
    serviceLine,
    category: cat,
    careSetting: client.careSetting,
    roleTitle: pick(ROLES_BY_CAT[cat]),
    status,
    positionsRequested: requested,
    positionsFilled: filled,
    missingFields: missing,
    completeness: missing.length ? Math.round((1 - missing.length / 8) * 100) : 100,
    firstCompleteAt: complete,
    daysAged: complete ? Math.max(0, -created - 1 - held) : 0,
    heldDays: held,
    ownerId: owner,
    allocatedRecruiterIds: allocated,
    sourceChannel: channel,
    inboundRecordId: channel === 'verbal' ? undefined : `inb-${String(i + 1).padStart(3, '0')}`,
    rateMatched: !chance(0.18),
    rateReference: `${pick(ROLES_BY_CAT[cat])} · ${loc.name.split('—')[1]?.trim() ?? 'Main'}`,
    attributes: attrsFor(cat),
    targetJoinDate: serviceLine === 'permanent' ? dateOnly(int(10, 60)) : undefined,
    startDate: serviceLine === 'contractual' ? dateOnly(int(2, 20)) : undefined,
    createdAt: iso(created),
    createdBy: channel === 'verbal' ? 'Rakesh Iyer' : 'Apollo platform',
    closeReason: status === 'closed' ? 'Filled by client directly' : undefined,
    holdReason: status === 'on_hold' ? 'Client budget review' : undefined,
    versions: [
      { version: 1, changedFields: [], changeSource: channel === 'verbal' ? 'manual' : 'inbound_revision', createdAt: iso(created), createdBy: channel === 'verbal' ? 'Rakesh Iyer' : 'Apollo platform' },
      ...(chance(0.4) ? [{ version: 2, changedFields: ['positionsRequested', 'startDate'], changeSource: 'manual' as const, createdAt: iso(created + 4), createdBy: 'Priya Nair' }] : []),
    ],
    transitions,
    allocations: allocated.map((r, k) => ({ id: `alc-${i}-${k}`, recruiterId: r, allocatedAt: iso(created + 3, 9, 15), allocatedBy: 'usr-001' })),
    priorityScore: Number((rnd() * 100).toFixed(1)),
    priorityFactors: { urgency: Number((rnd() * 40).toFixed(1)), value: Number((rnd() * 35).toFixed(1)), age: Number((rnd() * 25).toFixed(1)) },
  }
})

export const shiftLines: T.ShiftDemandLine[] = requisitions
  .filter((r) => r.serviceLine === 'contractual')
  .flatMap((r) =>
    Array.from({ length: 14 }, (_, k) => {
      const req = int(1, 3)
      const filled = chance(0.55) ? int(0, req) : 0
      return {
        id: `sdl-${r.id.slice(4)}-${k}`,
        requisitionId: r.id,
        shiftDate: dateOnly(-7 + k),
        startsAt: pick(['07:00', '14:00', '20:00']),
        endsAt: pick(['15:00', '22:00', '08:00']),
        positionsRequested: req,
        positionsFilled: filled,
        visitAddress: r.careSetting === 'home_healthcare' ? `${int(1, 90)}, ${pick(['Anna Nagar', 'Adyar', 'Indiranagar', 'Kukatpally'])}` : undefined,
        state: (filled >= req ? 'filled' : filled > 0 ? 'partially_filled' : 'open') as T.ShiftDemandLine['state'],
      }
    }),
  )

/* ---------- inbound ---------- */
const SAMPLE_EMAIL = `Dear Apollo team,

We urgently need 3 ICU staff nurses for our Greams Road unit, starting next Monday.
Minimum 3 years ICU experience. Shift pattern is rotating 8-hour.

Regards,
Latha Venkatesh
Nursing Superintendent`

const SAMPLE_WA = `Hi, need 2 dialysis nurses Vanagaram from 1st. Same rate as last time pls.`

export const inboundRecords: T.InboundRecord[] = Array.from({ length: 22 }, (_, i) => {
  const client = chance(0.82) ? clients[i % clients.length] : undefined
  const channel: T.Channel = pick(['email', 'whatsapp_text', 'whatsapp_voice', 'spreadsheet', 'hrms'])
  const state: T.InboundState = !client ? 'unmatched' : i < 12 ? 'consumed' : chance(0.4) ? 'unparseable' : chance(0.5) ? 'parsed' : 'identified'
  const conf = Number((0.4 + rnd() * 0.59).toFixed(2))
  return {
    id: `inb-${String(i + 1).padStart(3, '0')}`,
    channel,
    senderRaw: client ? senderIdentities.find((s) => s.clientId === client.id && (channel.startsWith('whatsapp') ? s.identityType === 'whatsapp' : s.identityType === 'email'))?.identityValue ?? 'unknown@sender.in' : pick(['newhospital@gmail.com', '+919845123456', 'hr@unknownclinic.in']),
    senderName: client ? client.tradingName : 'Unknown sender',
    clientId: client?.id,
    receivedAt: iso(-int(0, 12), int(7, 20), int(0, 59)),
    state,
    intentSet: state === 'unmatched' ? undefined : chance(0.85) ? 'demand' : 'candidate_response',
    intentConfidence: conf,
    rawPayload: channel === 'email' ? SAMPLE_EMAIL : channel === 'whatsapp_text' ? SAMPLE_WA : channel === 'spreadsheet' ? 'vacancies-august.xlsx (4 rows)' : channel === 'whatsapp_voice' ? '[voice note 0:42]' : '{"role":"Staff Nurse","positions":2,"unit":"NICU"}',
    transcript: channel === 'whatsapp_voice' ? 'We need two NICU nurses at Jubilee Hills from the first of next month, night shift mostly.' : undefined,
    hasAudio: channel === 'whatsapp_voice',
    consumedBy: state === 'consumed' ? `requisition:req-${String(i + 1).padStart(3, '0')}` : undefined,
    requisitionId: state === 'consumed' ? `req-${String(i + 1).padStart(3, '0')}` : undefined,
  }
})

export const duplicatePairs = [
  { id: 'dup-001', aId: 'req-004', bId: 'req-011', matchKeys: { client: true, role: true, positions: false, startDate: true }, score: 0.86, state: 'suspected' as const },
  { id: 'dup-002', aId: 'req-007', bId: 'req-019', matchKeys: { client: true, role: true, positions: true, startDate: false }, score: 0.79, state: 'suspected' as const },
]

/* ---------- verification ---------- */
const CHECK_TYPES = ['Council registration', 'Aadhaar identity', 'PAN', 'EPFO history', 'Qualification', 'Court records']

export const verificationCases: T.VerificationCase[] = candidates
  .filter((c) => c.profileState !== 'verified' || chance(0.25))
  .flatMap((c, i) =>
    CHECK_TYPES.slice(0, int(2, 5)).map((ct, k) => {
      const resolved = chance(0.35)
      const cause = pick(['candidate', 'registry', 'reviewer'] as const)
      return {
        id: `vfc-${i}-${k}`,
        candidateId: c.id,
        checkType: ct,
        credentialId: k === 0 ? c.credentials[0].id : undefined,
        state: (resolved ? 'resolved' : cause === 'registry' ? 'awaiting_registry' : cause === 'candidate' ? 'awaiting_candidate' : chance(0.5) ? 'manual_review' : 'queued') as T.VerificationCase['state'],
        outcome: resolved ? (chance(0.75) ? 'green' : chance(0.6) ? 'amber' : 'red') : undefined,
        pendencyCause: resolved ? undefined : cause,
        pendencySince: resolved ? undefined : iso(-int(1, 22)),
        registryAnswer: resolved ? pick(['Active registration confirmed', 'Record found, name mismatch on middle initial', 'No record returned by council']) : undefined,
        overridden: resolved && chance(0.1),
        overrideReason: resolved && chance(0.1) ? 'Physical certificate verified at branch' : undefined,
        openedAt: iso(-int(2, 30)),
        resolvedAt: resolved ? iso(-int(0, 10)) : undefined,
      }
    }),
  )

/* ---------- matching ---------- */
export const weightSets: T.WeightSet[] = (['nurse', 'doctor', 'allied_health'] as T.CandidateCategory[]).flatMap((cat) =>
  (['base_a', 'base_b'] as T.SupplyBase[]).map((base) => ({
    id: `wgt-${cat}-${base}`,
    category: cat,
    base,
    version: 1,
    effectiveFrom: dateOnly(-60),
    weights:
      base === 'base_b'
        ? { credential: 0.25, specialty_match: 0.2, availability: 0.3, recency: 0.15, outcomes: 0.07, certification: 0.03 }
        : { credential: 0.3, specialty_match: 0.25, availability: 0.15, recency: 0.1, outcomes: 0.15, certification: 0.05 },
    eligibility: { expired_credential: 'reduce', pending_verification: 'reduce', stale_availability: 'reduce' },
  })),
)

const CRITERIA = ['Council registration verified', 'ICU specialty match', 'Acuity level match', 'Within travel radius', 'Availability confirmed in last 7 days', 'BLS certification', '3+ years experience', 'No clashing shift']

export const rankedSets: T.RankedSet[] = requisitions
  .filter((r) => ['in_fulfilment', 'partially_filled', 'filled'].includes(r.status))
  .map((r, i) => {
    const pool = candidates.filter((c) => c.category === r.category && !c.isRetainedPool)
    const entries = pool.slice(0, int(6, 11)).map((c, k) => {
      const met = CRITERIA.filter(() => chance(0.5))
      const rest = CRITERIA.filter((x) => !met.includes(x))
      const partial = rest.filter(() => chance(0.4))
      const unmet = rest.filter((x) => !partial.includes(x))
      return {
        candidateId: c.id,
        rank: k + 1,
        score: Number((0.95 - k * 0.06 - rnd() * 0.03).toFixed(3)),
        met,
        partiallyMet: partial,
        unmet,
        availabilityStale: c.availabilityConfidence < 0.35,
        overridden: k === 2 && i === 0 ? { fromRank: 5, toRank: 3, reason: 'Worked this unit before — client asked for her by name', by: 'Rakesh Iyer' } : undefined,
      }
    })
    return {
      id: `rnk-${r.id.slice(4)}`,
      requisitionId: r.id,
      weightSetId: `wgt-${r.category}-${r.serviceLine === 'contractual' ? 'base_b' : 'base_a'}`,
      state: (chance(0.2) ? 'stale' : 'current') as T.RankedSet['state'],
      staleReason: chance(0.2) ? 'Requisition revised after this set was generated' : undefined,
      generatedAt: iso(-int(0, 5), int(9, 17)),
      entries,
    }
  })

export const shortlists: T.Shortlist[] = rankedSets.slice(0, 9).map((rs, i) => {
  const state: T.Shortlist['state'] = i < 3 ? 'responded' : i < 6 ? 'awaiting_client' : 'draft'
  return {
    id: `shl-${rs.requisitionId.slice(4)}`,
    requisitionId: rs.requisitionId,
    state,
    submittedAt: state === 'draft' ? undefined : iso(-int(1, 8)),
    submittedBy: state === 'draft' ? undefined : 'Rakesh Iyer',
    clientLinkId: state === 'draft' ? undefined : `lnk-shl-${i}`,
    entries: rs.entries.slice(0, int(3, 5)).map((e, k) => ({
      candidateId: e.candidateId,
      position: k + 1,
      addedFrom: (k === 3 ? 'search' : 'ranked_set') as 'search' | 'ranked_set',
      clientResponse: state === 'responded' ? pick(['accepted', 'rejected', 'interview_requested'] as const) : undefined,
      clientReason: state === 'responded' && chance(0.4) ? pick(['Insufficient ICU exposure', 'Salary expectation above band', 'Location not workable']) : undefined,
      respondedAt: state === 'responded' ? iso(-int(0, 4)) : undefined,
    })),
  }
})

/* ---------- selection ---------- */
export const interviews: T.Interview[] = shortlists.slice(0, 7).flatMap((sl, i) =>
  sl.entries.slice(0, int(1, 3)).map((e, k) => {
    const state: T.Interview['state'] = pick(['proposed', 'confirmed', 'held', 'feedback_recorded', 'cancelled'])
    return {
      id: `int-${i}-${k}`,
      requisitionId: sl.requisitionId,
      candidateId: e.candidateId,
      state,
      format: pick(['in_person', 'video', 'phone']),
      scheduledStart: state === 'proposed' ? undefined : iso(int(-6, 6), int(9, 17)),
      candidateConfirmedAt: state === 'proposed' ? undefined : iso(-int(1, 5)),
      clientConfirmedAt: state === 'proposed' ? undefined : iso(-int(1, 5)),
      rescheduleCount: chance(0.25) ? int(1, 3) : 0,
      cancellationReason: state === 'cancelled' ? 'Client rescheduled the panel' : undefined,
      feedback:
        state === 'feedback_recorded'
          ? { ratings: { 'Clinical knowledge': int(3, 5), Communication: int(2, 5), 'Unit fit': int(3, 5) }, comments: 'Strong on ventilator management. Slightly hesitant on escalation protocol.', submittedAt: iso(-int(0, 3)), source: chance(0.5) ? 'apollo' : 'client_link' }
          : undefined,
      recruiterId: pick(['usr-006', 'usr-007', 'usr-008']),
    }
  }),
)

export const selectionDecisions: T.SelectionDecision[] = interviews
  .filter((iv) => iv.state === 'feedback_recorded')
  .map((iv, i) => ({
    id: `sel-${i}`,
    requisitionId: iv.requisitionId,
    candidateId: iv.candidateId,
    decision: pick(['accepted', 'held', 'rejected'] as const),
    reasonCode: pick(['insufficient_experience', 'salary_expectation', 'location_mismatch', 'credential_pending']),
    reasonText: 'Recorded from the panel debrief.',
    decidedBy: 'Priya Nair',
    decidedAt: iso(-int(0, 4)),
  }))

export const offers: T.Offer[] = Array.from({ length: 12 }, (_, i) => {
  const rs = rankedSets[i % rankedSets.length]
  const state: T.Offer['state'] = (['sent', 'opened', 'signed', 'signed', 'expired', 'declined', 'generated'] as const)[i % 7]
  return {
    id: `ofr-${String(i + 1).padStart(3, '0')}`,
    reference: `OFR-2026-${200 + i}`,
    requisitionId: rs.requisitionId,
    candidateId: rs.entries[0].candidateId,
    state,
    ctc: int(3, 14) * 100000,
    placementFeePct: 5.5,
    contractVersion: 1,
    expiresAt: iso(int(-4, 9)),
    sentAt: state === 'generated' ? undefined : iso(-int(2, 12)),
    openedAt: ['opened', 'signed', 'declined'].includes(state) ? iso(-int(1, 8)) : undefined,
    signedAt: state === 'signed' ? iso(-int(0, 6)) : undefined,
    declinedReason: state === 'declined' ? 'Counter-offer from current employer' : undefined,
    templateName: 'Tamil Nadu · Staff Nurse · v3',
  }
})

/* ---------- placements & trial ---------- */
export const placements: T.Placement[] = Array.from({ length: 16 }, (_, i) => {
  const off = offers[i % offers.length]
  const req = requisitions.find((r) => r.id === off.requisitionId)!
  const joinOffset = -int(3, 120)
  const trialDay = Math.min(120, -joinOffset)
  const state: T.Placement['state'] =
    i === 3 ? 'dropped_out' : trialDay >= 90 ? (chance(0.85) ? 'trial_survived' : 'trial_ended') : 'in_trial'
  const isDoctor = req.category === 'doctor'
  const events: T.TrialEvent[] = [0, 7, 30, 60, 90].flatMap((d) =>
    (['candidate', 'client'] as const)
      .filter((aud) => (aud === 'client' ? d >= 30 : true))
      .map((aud) => {
        const due = joinOffset + d
        const st: T.TrialEvent['state'] = due > 0 ? 'scheduled' : due === 0 ? 'due' : chance(0.78) ? 'answered' : chance(0.5) ? 'escalated' : 'missed'
        const flagged = st === 'answered' && chance(0.18)
        return {
          id: `trv-${i}-${d}-${aud}`,
          dayOffset: d,
          audience: aud,
          dueOn: dateOnly(due),
          state: st,
          answers: (st === 'answered'
            ? aud === 'candidate'
              ? { Attendance: 'Regular', 'Salary on time': flagged ? 'No — delayed 9 days' : 'Yes', Preceptor: req.careSetting === 'home_healthcare' ? 'N/A' : 'Assigned', Accommodation: req.careSetting === 'home_healthcare' ? 'N/A' : 'Sorted' }
              : { 'How is it going': flagged ? 'Concerns about punctuality' : 'Going well', 'Still employed': 'Yes' }
            : undefined) as Record<string, string> | undefined,
          flagged,
        }
      }),
  )
  const day90 = events.find((e) => e.dayOffset === 90 && e.audience === 'client')
  const retention: T.RetentionRecord | undefined =
    state === 'trial_survived'
      ? {
          id: `ret-${i}`,
          outcome: 'retained',
          basis: chance(0.65) ? 'acknowledged' : 'deemed',
          recipientName: pick(CONTACT_NAMES),
          acknowledgedAt: iso(joinOffset + 90),
          deemedAt: iso(joinOffset + 90 + 14),
          deemedWindowDays: 14,
          deemedWindowSource: chance(0.5) ? 'client' : 'platform_default',
          contractVersion: 1,
        }
      : undefined
  if (retention && retention.basis === 'acknowledged') { retention.deemedAt = undefined }
  else if (retention) { retention.acknowledgedAt = undefined }
  return {
    id: `plc-${String(i + 1).padStart(3, '0')}`,
    reference: `PLC-2026-${300 + i}`,
    candidateId: off.candidateId,
    requisitionId: req.id,
    offerId: off.id,
    clientId: req.clientId,
    locationId: req.locationId,
    serviceLine: req.serviceLine,
    joiningDate: state === 'dropped_out' && chance(0.5) ? undefined : dateOnly(joinOffset),
    state,
    trialDay,
    contractVersion: 1,
    ctc: off.ctc,
    privileging: isDoctor ? { state: chance(0.7) ? 'granted' : 'requested', grantedFrom: dateOnly(joinOffset - 2) } : { state: 'not_required' },
    dropOut: state === 'dropped_out' ? { kind: 'left_early', reason: 'Accepted a role closer to home', occurredOn: dateOnly(joinOffset + 34) } : undefined,
    trialEvents: events,
    retentionRecord: retention,
    hasLinkRecipient: !chance(0.18),
    ...(day90 ? {} : {}),
  }
})

/* ---------- attendance & timesheets ---------- */
export const attendance: T.ShiftAttendance[] = shiftLines.slice(0, 90).map((sl, i) => {
  const req = requisitions.find((r) => r.id === sl.requisitionId)!
  const cand = candidates.filter((c) => c.bases.includes('base_b'))[i % Math.max(1, candidates.filter((c) => c.bases.includes('base_b')).length)]
  const past = new Date(sl.shiftDate) < TODAY
  const roll = rnd()
  const state: T.ShiftAttendance['state'] = !past ? 'expected' : roll < 0.72 ? 'checked_out' : roll < 0.8 ? 'checked_in' : roll < 0.88 ? 'exception' : roll < 0.94 ? 'no_show' : 'resolved'
  return {
    id: `att-${String(i + 1).padStart(3, '0')}`,
    shiftLineId: sl.id,
    requisitionId: sl.requisitionId,
    candidateId: cand?.id ?? candidates[0].id,
    clientId: req.clientId,
    locationId: req.locationId,
    shiftDate: sl.shiftDate,
    expectedStart: sl.startsAt,
    expectedEnd: sl.endsAt,
    checkedInAt: ['checked_in', 'checked_out', 'exception', 'resolved'].includes(state) ? `${sl.startsAt.slice(0, 2)}:${String(int(0, 25)).padStart(2, '0')}` : undefined,
    checkedOutAt: ['checked_out', 'resolved'].includes(state) ? sl.endsAt : undefined,
    locationFlag: req.careSetting === 'home_healthcare' ? (chance(0.6) ? 'unknown' : chance(0.7) ? 'within_expected' : 'outside_expected') : chance(0.9) ? 'within_expected' : 'outside_expected',
    wasOfflineSync: chance(0.15),
    state,
    exceptionKind: state === 'exception' ? pick(['missing_check_out', 'missing_check_in', 'unmatched_check_in', 'location_outside']) : undefined,
    hours: state === 'checked_out' || state === 'resolved' ? int(7, 9) : 0,
  }
})

export const timesheets: T.Timesheet[] = Array.from({ length: 12 }, (_, i) => {
  const client = clients.filter((c) => c.serviceLines.includes('contractual'))[i % clients.filter((c) => c.serviceLines.includes('contractual')).length]
  const loc = locations.find((l) => l.clientId === client.id)!
  const state: T.Timesheet['state'] = (['approved', 'sent_for_approval', 'deemed_approved', 'built', 'queried', 'invoiced', 'sent_for_approval'] as const)[i % 7]
  const lines: T.TimesheetLine[] = Array.from({ length: int(6, 14) }, (_, k) => {
    const hours = int(7, 9)
    const rate = int(1100, 2400)
    return { id: `tsl-${i}-${k}`, candidateId: candidates[(i * 3 + k) % candidates.length].id, shiftDate: dateOnly(-int(8, 20)), hours, rate, value: hours * Math.round(rate / 8), hasException: chance(0.12), queryReason: undefined }
  })
  const totalHours = lines.reduce((a, l) => a + l.hours, 0)
  const totalValue = lines.reduce((a, l) => a + l.value, 0)
  const windowDays = windowConfigs.find((w) => w.clientId === client.id)?.timesheetApprovalDays
  return {
    id: `tsh-${String(i + 1).padStart(3, '0')}`,
    reference: `TSH-2026-${500 + i}`,
    clientId: client.id,
    locationId: loc.id,
    periodStart: dateOnly(-21),
    periodEnd: dateOnly(-15),
    state,
    hasUnresolvedExceptions: lines.some((l) => l.hasException) && state === 'built',
    totalHours,
    totalValue,
    sentForApprovalAt: ['sent_for_approval', 'approved', 'deemed_approved', 'invoiced', 'queried'].includes(state) ? iso(-int(2, 9)) : undefined,
    approvalWindowDays: windowDays ?? 14,
    approvalWindowSource: windowDays ? 'client' : 'platform_default',
    approvedAt: ['approved', 'invoiced'].includes(state) ? iso(-int(0, 5)) : undefined,
    approvedByRecipient: ['approved', 'invoiced'].includes(state) ? pick(CONTACT_NAMES) : undefined,
    deemedAt: state === 'deemed_approved' ? iso(-int(0, 3)) : undefined,
    clientLinkId: ['sent_for_approval', 'approved', 'deemed_approved', 'queried'].includes(state) ? `lnk-tsh-${i}` : undefined,
    lines,
  }
})

/* ---------- billing ---------- */
export const billingTriggers: T.BillingTrigger[] = [
  ...placements.filter((p) => p.retentionRecord).map((p, i) => ({
    id: `btr-p-${i}`,
    triggerType: 'retention_day_90' as const,
    placementId: p.id,
    clientId: p.clientId,
    contractVersion: 1,
    basis: p.retentionRecord!.basis,
    recipientName: p.retentionRecord!.recipientName,
    state: 'consumed' as const,
    occurredAt: p.retentionRecord!.acknowledgedAt ?? p.retentionRecord!.deemedAt!,
    termsSnapshot: { permanentFeePct: 5.5, guaranteePeriodDays: 90, ctc: p.ctc },
  })),
  ...timesheets.filter((t) => ['approved', 'deemed_approved', 'invoiced'].includes(t.state)).map((t, i) => ({
    id: `btr-t-${i}`,
    triggerType: 'approved_timesheet' as const,
    timesheetId: t.id,
    clientId: t.clientId,
    contractVersion: 1,
    basis: (t.state === 'deemed_approved' ? 'deemed' : 'acknowledged') as 'deemed' | 'acknowledged',
    recipientName: t.approvedByRecipient,
    state: (t.state === 'invoiced' ? 'consumed' : 'confirmed') as 'consumed' | 'confirmed',
    occurredAt: t.approvedAt ?? t.deemedAt!,
    termsSnapshot: { rateUnit: 'per_shift', totalHours: t.totalHours },
  })),
]

export const invoices: T.Invoice[] = billingTriggers
  .filter((b) => b.state === 'consumed')
  .map((b, i) => {
    const perm = b.triggerType === 'retention_day_90'
    const p = perm ? placements.find((x) => x.id === b.placementId) : undefined
    const t = !perm ? timesheets.find((x) => x.id === b.timesheetId) : undefined
    const subtotal = perm ? Math.round((p!.ctc * 5.5) / 100) : t!.totalValue
    const tax = Math.round(subtotal * 0.18)
    return {
      id: `inv-${String(i + 1).padStart(3, '0')}`,
      reference: `INV-2026-${String(100 + i).padStart(6, '0')}`,
      invoiceType: (perm ? 'permanent_placement' : 'shift') as T.Invoice['invoiceType'],
      billingTriggerId: b.id,
      clientId: b.clientId,
      contractVersion: 1,
      periodStart: t?.periodStart,
      periodEnd: t?.periodEnd,
      subtotal,
      tax,
      total: subtotal + tax,
      state: (chance(0.7) ? 'raised' : 'exported') as T.Invoice['state'],
      raisedAt: iso(-int(0, 30)),
      lines: perm
        ? [{ id: `ivl-${i}-1`, description: `Permanent placement fee — ${candidates.find((c) => c.id === p!.candidateId)?.fullName}`, candidateId: p!.candidateId, quantity: 1, unitRate: subtotal, amount: subtotal, basis: `5.5% of CTC ₹${p!.ctc.toLocaleString('en-IN')}` }]
        : t!.lines.slice(0, 6).map((l, k) => ({ id: `ivl-${i}-${k}`, description: `Shift — ${candidates.find((c) => c.id === l.candidateId)?.fullName} · ${l.shiftDate}`, candidateId: l.candidateId, quantity: l.hours, unitRate: Math.round(l.rate / 8), amount: l.value, basis: `${l.hours}h @ ₹${Math.round(l.rate / 8)}/h` })),
    }
  })

export const receivables: T.Receivable[] = invoices.map((inv, i) => {
  const dueOffset = int(-40, 25)
  const settled = chance(0.4) ? inv.total : chance(0.25) ? Math.round(inv.total * 0.6) : 0
  return {
    id: `rcv-${i}`,
    invoiceId: inv.id,
    clientId: inv.clientId,
    amountDue: inv.total,
    amountSettled: settled,
    dueDate: dateOnly(dueOffset),
    state: (settled === inv.total ? 'settled' : settled > 0 ? 'part_settled' : 'open') as T.Receivable['state'],
    daysOverdue: dueOffset < 0 && settled < inv.total ? -dueOffset : 0,
  }
})

/* ---------- engagement ---------- */
export const segments: T.Segment[] = (['nurse', 'doctor', 'allied_health'] as T.CandidateCategory[]).flatMap((cat) =>
  (['base_a', 'base_b'] as T.SupplyBase[]).map((base) => {
    const count = candidates.filter((c) => c.category === cat && c.bases.includes(base)).length * (base === 'base_b' ? 42 : 18)
    const interval = base === 'base_b' ? 3.5 : 21
    const perMonth = Math.round((count * 30) / interval)
    return {
      id: `seg-${cat}-${base}`,
      code: `${cat}_${base}`,
      name: `${cat === 'allied_health' ? 'Allied health' : cat === 'nurse' ? 'Nurses' : 'Doctors'} · ${base === 'base_a' ? 'Base A (permanent)' : 'Base B (shift)'}`,
      category: cat,
      base,
      candidateCount: count,
      isEnabled: base === 'base_b' ? cat === 'nurse' : false,
      cadence: {
        intervalDays: interval,
        channelOrder: base === 'base_b' ? ['whatsapp', 'sms', 'push'] : ['email', 'whatsapp'],
        questionSet: base === 'base_b' ? 'Shift availability windows' : 'Notice period check',
        stalenessThreshold: base === 'base_b' ? 0.4 : 0.25,
        decayHalfLifeDays: base === 'base_b' ? 5 : 30,
      },
      projectedMonthlyMessages: perMonth,
      projectedMonthlyCost: Math.round(perMonth * 0.72),
    }
  }),
)

export const cadenceRuns: T.CadenceRun[] = Array.from({ length: 14 }, (_, i) => {
  const seg = segments.filter((s) => s.isEnabled)[0] ?? segments[0]
  const sel = int(180, 420)
  return {
    id: `cdr-${i}`,
    segmentId: seg.id,
    runDate: dateOnly(-i),
    selectedCount: sel,
    suppressedOptOut: int(3, 22),
    suppressedFrequency: int(5, 40),
    suppressedConsent: int(40, 120),
    projectedCostUnits: Math.round(sel * 0.72),
  }
})

export const availabilityResponses: T.AvailabilityResponse[] = Array.from({ length: 18 }, (_, i) => {
  const c = candidates[i * 2 % candidates.length]
  const structured = chance(0.55)
  const conf = structured ? 1 : Number((0.3 + rnd() * 0.65).toFixed(2))
  return {
    id: `avr-${i}`,
    candidateId: c.id,
    channel: structured ? (chance(0.5) ? 'app' : 'whatsapp') : chance(0.5) ? 'whatsapp' : 'voice',
    payload: structured ? 'Available · nights · within 15 km' : '',
    rawText: structured ? undefined : pick(['can do nights only this week not weekend', 'maybe after 5th, depends on my exams', 'yes available anytime', 'no. dont call again']),
    interpreted: structured ? undefined : pick(['Available · nights · weekdays only', 'Available from 5 Sep', 'Available · any shift', 'Opt-out requested']),
    isStructured: structured,
    confidence: conf,
    state: (structured ? 'confirmed' : conf < 0.8 ? 'needs_review' : 'confirmed') as T.AvailabilityResponse['state'],
    receivedAt: iso(-int(0, 6), int(8, 21), int(0, 59)),
  }
})

export const voiceCalls: T.VoiceCall[] = Array.from({ length: 16 }, (_, i) => {
  const state: T.VoiceCall['state'] = (['completed', 'completed', 'no_answer', 'completed', 'failed'] as const)[i % 5]
  return {
    id: `vcl-${i}`,
    candidateId: candidates[(i * 3) % candidates.length].id,
    campaignId: 'vcp-001',
    state,
    durationSeconds: state === 'completed' ? int(28, 95) : 0,
    transcript: state === 'completed' ? 'Namaste, this is Apollo. Are you available for shifts this week? … Yes, I can do nights from Thursday.' : undefined,
    extractionConfidence: state === 'completed' ? Number((0.5 + rnd() * 0.49).toFixed(2)) : undefined,
    costUnits: state === 'completed' ? Number((rnd() * 2 + 0.5).toFixed(2)) : 0,
    startedAt: iso(-int(0, 5), int(10, 19), int(0, 59)),
  }
})

/* ---------- messaging ---------- */
export const templates: T.Template[] = [
  { id: 'tpl-1', code: 'requisition_followup', name: 'Requisition follow-up — missing fields', channel: 'whatsapp', purpose: 'operational', body: 'Hi {{contact.firstName}}, to publish your request for {{requisition.roleTitle}} we still need: {{missingFields}}. Reply here with the detail.', variables: ['contact.firstName', 'requisition.roleTitle', 'missingFields'], approvalState: 'approved', approvalSubmittedAt: iso(-38), isActive: true },
  { id: 'tpl-2', code: 'availability_check', name: 'Availability check — Base B', channel: 'whatsapp', purpose: 'cadence', body: 'Hi {{candidate.firstName}}, are you available for shifts this week? Tap a button below.', variables: ['candidate.firstName'], approvalState: 'approved', approvalSubmittedAt: iso(-33), isActive: true },
  { id: 'tpl-3', code: 'offer_delivery', name: 'Offer delivery', channel: 'whatsapp', purpose: 'contractual', body: 'Congratulations {{candidate.firstName}} — your offer from {{client.name}} is ready. Open to review and sign.', variables: ['candidate.firstName', 'client.name'], approvalState: 'submitted', approvalSubmittedAt: iso(-9), isActive: true },
  { id: 'tpl-4', code: 'day90_link', name: 'Day-90 retention check', channel: 'whatsapp', purpose: 'operational', body: 'Hi {{contact.firstName}}, one question about {{candidate.firstName}} at {{location.name}}. Tap to answer.', variables: ['contact.firstName', 'candidate.firstName', 'location.name'], approvalState: 'approved', approvalSubmittedAt: iso(-30), isActive: true },
  { id: 'tpl-5', code: 'timesheet_approval', name: 'Timesheet approval request', channel: 'email', purpose: 'operational', body: 'The timesheet for {{period}} is ready for your approval.', variables: ['period'], approvalState: 'not_required', isActive: true },
  { id: 'tpl-6', code: 'otp', name: 'Candidate OTP', channel: 'sms', purpose: 'statutory', body: '{{code}} is your Apollo verification code. Valid 10 minutes.', variables: ['code'], approvalState: 'not_required', isActive: true },
  { id: 'tpl-7', code: 'credential_expiry', name: 'Credential expiring', channel: 'push', purpose: 'operational', body: 'Your {{credential.type}} expires on {{credential.validTo}}. Upload a renewal.', variables: ['credential.type', 'credential.validTo'], approvalState: 'not_required', isActive: true },
  { id: 'tpl-8', code: 'shift_reminder', name: 'Shift reminder', channel: 'push', purpose: 'operational', body: 'Your shift at {{location.name}} starts at {{startsAt}}. Remember to check in.', variables: ['location.name', 'startsAt'], approvalState: 'not_required', isActive: true },
]

const CAUSES = ['demand.followup', 'engagement.cadence', 'selection.offer', 'placement.checkin', 'auth.otp', 'billing.dunning']

export const messages: T.Message[] = Array.from({ length: 60 }, (_, i) => {
  const t = templates[i % templates.length]
  const status: T.Message['status'] = (['delivered', 'delivered', 'read', 'sent', 'failed', 'delivered', 'given_up'] as const)[i % 7]
  const isCand = t.purpose === 'cadence' || t.channel === 'push' || t.code === 'otp'
  const c = candidates[i % candidates.length]
  const ct = clientContacts[i % clientContacts.length]
  return {
    id: `msg-${String(i + 1).padStart(3, '0')}`,
    templateCode: t.code,
    channel: t.channel,
    cause: CAUSES[i % CAUSES.length],
    recipientType: isCand ? 'candidate' : 'client_contact',
    recipientName: isCand ? c.fullName : ct.fullName,
    recipientAddress: isCand ? c.phone : t.channel === 'email' ? ct.email : ct.whatsapp,
    status,
    queuedAt: iso(-int(0, 9), int(7, 21), int(0, 59)),
    deliveredAt: ['delivered', 'read'].includes(status) ? iso(-int(0, 9), int(7, 21), int(0, 59)) : undefined,
    costUnits: t.channel === 'whatsapp' ? 0.72 : t.channel === 'sms' ? 0.18 : 0,
    error: status === 'failed' ? 'Provider rejected: template not approved for this locale' : status === 'given_up' ? 'Number unreachable after 5 attempts' : undefined,
    body: t.body.replace(/\{\{[^}]+\}\}/g, (m) => (m.includes('firstName') ? (isCand ? c.fullName.split(' ')[0] : ct.fullName.split(' ')[0]) : '…')),
  }
})

/* ---------- links ---------- */
export const linkTypes: T.LinkType[] = [
  { code: 'shortlist_response', name: 'Shortlist response', validityHours: 168, isBillingTrigger: false, canBeBillingTrigger: false, supportsDeemed: false, consumer: '03-08 Selection' },
  { code: 'day_30_check_in', name: 'Day 30 check-in', validityHours: 120, isBillingTrigger: false, canBeBillingTrigger: false, supportsDeemed: false, consumer: '03-09 Placement' },
  { code: 'day_60_check_in', name: 'Day 60 check-in', validityHours: 120, isBillingTrigger: false, canBeBillingTrigger: false, supportsDeemed: false, consumer: '03-09 Placement' },
  { code: 'day_90_retention', name: 'Day 90 retention', validityHours: 336, isBillingTrigger: true, canBeBillingTrigger: true, supportsDeemed: true, consumer: '03-09 → 03-11 Billing' },
  { code: 'timesheet_approval', name: 'Timesheet approval', validityHours: 240, isBillingTrigger: false, canBeBillingTrigger: true, supportsDeemed: true, consumer: '03-10 → 03-11 Billing' },
]

export const clientLinks: T.ClientLink[] = [
  ...shortlists.filter((s) => s.clientLinkId).map((s, i) => ({
    id: s.clientLinkId!,
    token: `sl-${1000 + i}`,
    linkTypeCode: 'shortlist_response' as const,
    clientId: requisitions.find((r) => r.id === s.requisitionId)!.clientId,
    recipientId: clientContacts[i % clientContacts.length].id,
    subjectType: 'shortlist' as const,
    subjectId: s.id,
    state: (s.state === 'responded' ? 'answered' : chance(0.5) ? 'opened' : 'sent') as T.ClientLink['state'],
    issuedAt: s.submittedAt!,
    sentAt: s.submittedAt!,
    firstOpenedAt: s.state === 'responded' ? iso(-int(0, 3)) : undefined,
    answeredAt: s.state === 'responded' ? iso(-int(0, 3)) : undefined,
    expiresAt: iso(int(1, 6)),
  })),
  ...placements.slice(0, 10).flatMap((p, i) =>
    [30, 60, 90].map((d, k) => {
      const due = p.trialDay - d
      const st: T.ClientLink['state'] = due < 0 ? 'issued' : due > 20 ? (chance(0.7) ? 'answered' : 'deemed') : chance(0.5) ? 'opened' : 'sent'
      return {
        id: `lnk-p-${i}-${d}`,
        token: `${d === 90 ? 'r90' : 'ci'}-${2000 + i * 3 + k}`,
        linkTypeCode: (d === 90 ? 'day_90_retention' : d === 60 ? 'day_60_check_in' : 'day_30_check_in') as T.LinkTypeCode,
        clientId: p.clientId,
        recipientId: clientContacts[i % clientContacts.length].id,
        subjectType: 'placement' as const,
        subjectId: p.id,
        state: st,
        issuedAt: iso(-Math.max(0, due)),
        sentAt: iso(-Math.max(0, due)),
        firstOpenedAt: ['opened', 'answered', 'deemed'].includes(st) ? iso(-Math.max(0, due - 1)) : undefined,
        answeredAt: st === 'answered' ? iso(-Math.max(0, due - 1)) : undefined,
        expiresAt: iso(-Math.max(0, due) + 14),
        deemedAt: st === 'deemed' ? iso(-Math.max(0, due) + 14) : undefined,
        deemedWindowDays: st === 'deemed' ? 14 : undefined,
        deemedWindowSource: st === 'deemed' ? ('platform_default' as const) : undefined,
      }
    }),
  ),
  ...timesheets.filter((t) => t.clientLinkId).map((t, i) => ({
    id: t.clientLinkId!,
    token: `ts-${3000 + i}`,
    linkTypeCode: 'timesheet_approval' as const,
    clientId: t.clientId,
    recipientId: clientContacts[(i + 1) % clientContacts.length].id,
    subjectType: 'timesheet' as const,
    subjectId: t.id,
    state: (t.state === 'approved' ? 'answered' : t.state === 'deemed_approved' ? 'deemed' : t.state === 'queried' ? 'answered' : 'sent') as T.ClientLink['state'],
    issuedAt: t.sentForApprovalAt!,
    sentAt: t.sentForApprovalAt!,
    firstOpenedAt: t.approvedAt ?? undefined,
    answeredAt: t.approvedAt ?? undefined,
    expiresAt: iso(int(1, 8)),
    deemedAt: t.deemedAt,
    deemedWindowDays: t.approvalWindowDays,
    deemedWindowSource: t.approvalWindowSource,
  })),
]

/* ---------- audit ---------- */
export const auditEntries: T.AuditEntry[] = [
  ...requisitions.flatMap((r) =>
    r.transitions.map((t, k) => ({
      id: `aud-${r.id}-${k}`,
      entityType: 'requisition',
      entityId: r.id,
      action: t.to,
      actorLabel: t.actor,
      actorType: (t.actor === 'Apollo platform' ? 'system' : 'staff') as T.AuditEntry['actorType'],
      occurredAt: t.occurredAt,
      summary: t.from ? `${t.actor} moved the requisition from ${t.from.replace(/_/g, ' ')} to ${t.to.replace(/_/g, ' ')}` : `${t.actor} created the requisition`,
      reason: t.reason,
    })),
  ),
  ...placements.flatMap((p, i) => [
    { id: `aud-plc-${i}-1`, entityType: 'placement', entityId: p.id, action: 'joined', actorLabel: 'Priya Nair', actorType: 'staff' as const, occurredAt: iso(-p.trialDay), summary: `Priya Nair confirmed joining on ${p.joiningDate ?? '—'} — the 90-day clock started` },
    ...(p.retentionRecord ? [{ id: `aud-plc-${i}-2`, entityType: 'placement', entityId: p.id, action: 'retention', actorLabel: p.retentionRecord.basis === 'deemed' ? 'Apollo platform' : p.retentionRecord.recipientName!, actorType: (p.retentionRecord.basis === 'deemed' ? 'system' : 'link') as T.AuditEntry['actorType'], occurredAt: p.retentionRecord.acknowledgedAt ?? p.retentionRecord.deemedAt!, summary: p.retentionRecord.basis === 'deemed' ? 'Retention deemed confirmed — client did not respond within 14 days' : `${p.retentionRecord.recipientName} confirmed the placement is still in post at day 90` }] : []),
  ]),
  ...candidates.slice(0, 20).map((c, i) => ({ id: `aud-cnd-${i}`, entityType: 'candidate', entityId: c.id, action: 'created', actorLabel: c.source === 'app' ? c.fullName : c.source === 'migration' ? 'Apollo platform' : 'Deepa Menon', actorType: (c.source === 'app' ? 'candidate' : c.source === 'migration' ? 'system' : 'staff') as T.AuditEntry['actorType'], occurredAt: c.createdAt, summary: c.source === 'migration' ? 'Migrated from CPAL — lineage retained to source record' : c.source === 'app' ? `${c.fullName} registered through the candidate app` : 'Created by the verification team' })),
]

/* ---------- admin / ops ---------- */
export const jobRuns: T.JobRun[] = Array.from({ length: 24 }, (_, i) => {
  const queues = ['engagement.cadence-run', 'links.expire-and-deem', 'billing.trigger-sweep', 'messaging.send', 'adapters.check', 'reporting.refresh-marts', 'demand.followup-escalation', 'migration.load']
  const q = queues[i % queues.length]
  const status: T.JobRun['status'] = (['completed', 'completed', 'completed', 'failed', 'dead_letter', 'running', 'completed'] as const)[i % 7]
  return {
    id: `job-${String(i + 1).padStart(3, '0')}`,
    queue: q,
    jobClass: q.includes('cadence') || q.includes('migration') || q.includes('reporting') ? 'batch' : q.includes('adapters') || q.includes('messaging') ? 'provider' : 'schedule',
    status,
    attempt: status === 'dead_letter' ? 5 : 1,
    maxAttempts: 5,
    rowsAffected: status === 'completed' ? int(1, 480) : undefined,
    enqueuedAt: iso(-int(0, 3), int(0, 23), int(0, 59)),
    finishedAt: ['completed', 'failed', 'dead_letter'].includes(status) ? iso(-int(0, 3), int(0, 23), int(0, 59)) : undefined,
    error: status === 'failed' ? 'UpstreamError: provider timed out after 30s' : status === 'dead_letter' ? 'UpstreamUnavailableError: registry returned 503 five times' : undefined,
  }
})

export const registries: T.Registry[] = [
  { code: 'inc_nuid', name: 'Indian Nursing Council — NUID/NRTS', market: 'IN', interfaceType: 'certification', mode: 'api', categories: ['nurse'], costPerCheck: 42, slaHours: 4, errorRate: 0.03, lastSuccessAt: iso(0, 8, 12) },
  { code: 'tn_council', name: 'Tamil Nadu Nurses & Midwives Council', market: 'IN', interfaceType: 'certification', mode: 'manual', categories: ['nurse'], costPerCheck: 0, slaHours: 72, errorRate: 0, lastSuccessAt: iso(-1, 15, 30) },
  { code: 'nmc', name: 'National Medical Commission', market: 'IN', interfaceType: 'certification', mode: 'api', categories: ['doctor'], costPerCheck: 55, slaHours: 6, errorRate: 0.11, lastSuccessAt: iso(0, 7, 40) },
  { code: 'smc_ts', name: 'Telangana State Medical Council', market: 'IN', interfaceType: 'certification', mode: 'manual', categories: ['doctor'], costPerCheck: 0, slaHours: 96, errorRate: 0, lastSuccessAt: iso(-3, 11, 0) },
  { code: 'ahpc', name: 'Allied & Healthcare Professions Council', market: 'IN', interfaceType: 'qualification', mode: 'manual', categories: ['allied_health'], costPerCheck: 0, slaHours: 120, errorRate: 0, lastSuccessAt: iso(-5, 9, 0) },
  { code: 'aggregator_aadhaar', name: 'Aadhaar via DigiLocker (aggregator)', market: 'IN', interfaceType: 'identity', mode: 'api', categories: ['nurse', 'doctor', 'allied_health'], costPerCheck: 18, slaHours: 1, errorRate: 0.02, lastSuccessAt: iso(0, 9, 5) },
  { code: 'aggregator_pan', name: 'PAN (aggregator)', market: 'IN', interfaceType: 'identity', mode: 'api', categories: ['nurse', 'doctor', 'allied_health'], costPerCheck: 12, slaHours: 1, errorRate: 0.01, lastSuccessAt: iso(0, 9, 2) },
  { code: 'aggregator_epfo', name: 'EPFO history (aggregator)', market: 'IN', interfaceType: 'identity', mode: 'disabled', categories: ['nurse', 'doctor', 'allied_health'], costPerCheck: 25, slaHours: 12, errorRate: 0.08, lastSuccessAt: iso(-9, 14, 0) },
]

export const openDecisions: T.OpenDecision[] = [
  { ref: 'OI-A-13', question: 'How long is the guarantee period, and does it run past day 90?', owner: 'Apollo', blocks: '03-11, 03-09, 03-01, 03-20', assumption: 'Aligned to the 90-day trial. If longer, credit and debit notes move out of Phase 7.', isEstimateBlocker: true, source: 'Part A' },
  { ref: 'OI-A-02', question: 'How much data is in CPAL, and what condition is it in?', owner: 'Apollo + Hiresense', blocks: '03-13, 04-15', assumption: 'A10 cannot be sized at all. Figures are placeholders.', isEstimateBlocker: true, source: 'Part A' },
  { ref: 'OI-A-09', question: 'Which provider will make the automated phone calls?', owner: 'Apollo', blocks: '04-04, 03-06', assumption: 'Stub adapter behind the interface.', isEstimateBlocker: true, source: 'Part A' },
  { ref: 'OI-A-12', question: 'A13 recipient identity model — per client, location, requisition or placement?', owner: 'Tamajit Mukherjee', blocks: '02-14, 03-09, 03-11', assumption: 'Four scope columns, exactly one non-null, so the answer is a data change.', isEstimateBlocker: false, source: 'Part A' },
  { ref: 'OI-A-11', question: 'Ranking input weighting model and its configurability', owner: 'Tamajit Mukherjee', blocks: '03-07, 03-08', assumption: 'Built to the more configurable possibility; recruiter overrides become the specification.', isEstimateBlocker: false, source: 'Part A' },
  { ref: 'OI-HS-01', question: 'Does a site-resident recruiter see only their site, or the whole base?', owner: 'Shallu Kakkar', blocks: 'Every list in the platform', assumption: 'AS-18 — every scoped query takes scopeLocationIds; R1 resolver returns all locations.', isEstimateBlocker: false, source: 'Hiresense' },
  { ref: 'OI-HS-05', question: 'How many messages will the platform send per month?', owner: 'Shallu Kakkar', blocks: '02-09, 03-06, 04-01', assumption: 'Cost units recorded per call; projection shown before enabling a cadence.', isEstimateBlocker: true, source: 'Hiresense' },
  { ref: 'OI-HS-07', question: 'Who supplies document reading, e-signature and WhatsApp?', owner: 'Tamajit Mukherjee', blocks: '04-01, 04-10, 04-11', assumption: 'Stubs behind interfaces; WhatsApp approval is a calendar dependency.', isEstimateBlocker: true, source: 'Hiresense' },
  { ref: 'OI-M3-03', question: 'How many client HR systems must we connect to?', owner: 'Suman Reddy', blocks: '04-07, 03-02', assumption: 'Framework priceable; connector count is not.', isEstimateBlocker: true, source: 'Part B M3' },
  { ref: 'OI-M3-04', question: 'How many different client spreadsheet layouts must we read?', owner: 'Shallu Kakkar', blocks: '04-08, 03-02', assumption: 'Mapping screen priceable; per-client mapping is not.', isEstimateBlocker: true, source: 'Part B M3' },
  { ref: 'OI-M3-02', question: 'Dedupe rule for the same requirement arriving on two channels', owner: 'Tamajit Mukherjee', blocks: '03-02, 03-03', assumption: 'No automatic merge anywhere; surfaces as a suspected duplicate.', isEstimateBlocker: false, source: 'Part B M3' },
  { ref: 'OI-M3-12', question: 'Does a requisition auto-close on reaching filled?', owner: 'Shallu Kakkar', blocks: '03-03', assumption: 'Explicit act; auto-close configurable, defaulted off.', isEstimateBlocker: false, source: 'Part B M3' },
]

export const associateProfiles: T.AssociateProfile[] = placements.filter((p) => p.serviceLine === 'contractual').slice(0, 8).map((p, i) => {
  const state: T.AssociateProfile['state'] = (['complete', 'in_progress', 'verified', 'not_started'] as const)[i % 4]
  return {
    id: `asp-${i}`,
    candidateId: p.candidateId,
    placementId: p.id,
    state,
    missingMandatory: state === 'complete' || state === 'verified' ? [] : ['Bank IFSC', 'UAN'],
    bankMasked: `••••••${int(1000, 9999)}`,
    uan: `1012${int(10000000, 99999999)}`,
    forms: [
      { code: 'pf_form_11', name: 'PF Form 11', state: state === 'not_started' ? 'pending' : chance(0.6) ? 'verified' : 'submitted' },
      { code: 'uan_transfer', name: 'UAN transfer', state: state === 'not_started' ? 'pending' : chance(0.5) ? 'submitted' : 'returned', returnedReason: chance(0.5) ? 'Previous employer code missing' : undefined },
      { code: 'gratuity_nomination', name: 'Gratuity nomination', state: state === 'verified' ? 'verified' : 'pending' },
    ],
    checklist: [
      { documentType: 'Aadhaar', state: 'accepted', blocksPayroll: true },
      { documentType: 'PAN', state: state === 'not_started' ? 'awaiting' : 'accepted', blocksPayroll: true },
      { documentType: 'Cancelled cheque', state: chance(0.5) ? 'awaiting' : 'received', blocksPayroll: true },
      { documentType: 'Previous payslip', state: 'awaiting', blocksPayroll: false },
    ],
  }
})

export const workforceRequests: T.WorkforceRequest[] = Array.from({ length: 10 }, (_, i) => {
  const type = (['salary_revision', 'advance', 'hold', 'release'] as const)[i % 4]
  const c = candidates[i * 4 % candidates.length]
  const amount = type === 'advance' ? int(5, 30) * 1000 : int(18, 45) * 1000
  return {
    id: `wfr-${i}`,
    requestType: type,
    subjectName: c.fullName,
    beforeValue: type === 'salary_revision' ? `₹${(amount - 4000).toLocaleString('en-IN')}/month` : type === 'hold' ? 'Active' : '—',
    afterValue: type === 'salary_revision' ? `₹${amount.toLocaleString('en-IN')}/month` : type === 'hold' ? 'On hold' : type === 'release' ? 'Active' : `₹${amount.toLocaleString('en-IN')} advance`,
    valueAmount: amount,
    state: (['submitted', 'submitted', 'approved', 'rejected', 'applied'] as const)[i % 5],
    raisedBy: pick(['Deepa Menon', 'Nisha Bhatt', 'Sanjana Rao']),
    raisedAt: iso(-int(0, 8)),
    approvedBy: i % 5 >= 2 ? 'Nisha Bhatt' : undefined,
    rejectedReason: i % 5 === 3 ? 'Effective date is retrospective — needs leadership approval' : undefined,
  }
})

export const payrollCycles: T.PayrollCycle[] = [
  { id: 'pay-001', periodStart: dateOnly(-52), periodEnd: dateOnly(-22), state: 'closed', associateCount: 118, blockedCount: 0, grossTotal: 4820000, netTotal: 4315000 },
  { id: 'pay-002', periodStart: dateOnly(-22), periodEnd: dateOnly(8), state: 'open', associateCount: 126, blockedCount: 7, grossTotal: 0, netTotal: 0 },
]

/* ---------- reporting series ---------- */
export const funnelData = [
  { stage: 'Requisitions', count: 268 },
  { stage: 'Ranked', count: 241 },
  { stage: 'Shortlisted', count: 176 },
  { stage: 'Client response', count: 132 },
  { stage: 'Interviewed', count: 98 },
  { stage: 'Offered', count: 61 },
  { stage: 'Joined', count: 44 },
  { stage: 'Day 90', count: 33 },
]

export const fillSeries = Array.from({ length: 12 }, (_, i) => ({
  month: ['Sep', 'Oct', 'Nov', 'Dec', 'Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug'][i],
  fillRate: 48 + Math.round(rnd() * 34),
  timeToFill: 12 + Math.round(rnd() * 16),
}))

export const timeToFillDistribution = [
  { band: '0–7d', count: 18 },
  { band: '8–14d', count: 41 },
  { band: '15–21d', count: 33 },
  { band: '22–30d', count: 19 },
  { band: '31–45d', count: 11 },
  { band: '46d+', count: 7 },
]

export const survivalCurve = [0, 7, 14, 30, 45, 60, 75, 90].map((d, i) => ({
  day: `Day ${d}`,
  nurses: Math.round(100 - i * 2.1 - rnd() * 3),
  doctors: Math.round(100 - i * 1.4 - rnd() * 2),
  allied: Math.round(100 - i * 2.6 - rnd() * 4),
}))

export const stageLoss = [
  { stage: 'Ranked → Shortlisted', lost: 65, reason: 'Availability stale' },
  { stage: 'Shortlisted → Client response', lost: 44, reason: 'No client response' },
  { stage: 'Client response → Interview', lost: 34, reason: 'Rejected — insufficient experience' },
  { stage: 'Interview → Offer', lost: 37, reason: 'Rejected at panel' },
  { stage: 'Offer → Joined', lost: 17, reason: 'Counter-offer' },
  { stage: 'Joined → Day 90', lost: 11, reason: 'Left early' },
]

export const channelPerformance = [
  { channel: 'Email', requisitions: 96, completeness: 71, placements: 18 },
  { channel: 'WhatsApp text', requisitions: 62, completeness: 58, placements: 11 },
  { channel: 'Spreadsheet', requisitions: 48, completeness: 83, placements: 9 },
  { channel: 'WhatsApp voice', requisitions: 31, completeness: 44, placements: 4 },
  { channel: 'Client HRMS', requisitions: 19, completeness: 97, placements: 6 },
  { channel: 'Verbal', requisitions: 42, completeness: 88, placements: 12 },
]

export const recruiterPerformance = users
  .filter((u) => u.roles.includes('recruiter'))
  .map((u) => ({
    name: u.fullName,
    isSiteResident: u.isSiteResident,
    held: int(9, 19),
    fillRate: int(38, 82),
    timeToFill: int(11, 29),
    placements: int(2, 14),
  }))

export const rateVariance = clients.slice(0, 6).flatMap((c) =>
  ['ICU', 'NICU', 'Dialysis'].map((sp) => {
    const baseline = int(1200, 2200)
    const agreed = Math.round(baseline * (0.9 + rnd() * 0.25))
    return { client: c.tradingName, specialty: sp, baseline, agreed, variancePct: Number((((agreed - baseline) / baseline) * 100).toFixed(1)) }
  }),
)
