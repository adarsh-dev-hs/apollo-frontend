/* Fake API. Latency, in-session mutations, and everything the screens read.
   Swap these functions for real fetch() calls when the backend lands — the
   shapes already match docs/01-04 API contract. */
import * as seed from './seed'
import type * as T from '@/types'

const LATENCY = [120, 380] as const
const wait = () => new Promise<void>((r) => setTimeout(r, LATENCY[0] + Math.random() * (LATENCY[1] - LATENCY[0])))

/* ---- mutable in-memory store, cloned from the seed on first load ---- */
const clone = <X,>(x: X): X => JSON.parse(JSON.stringify(x))

export const db = {
  users: clone(seed.users),
  clients: clone(seed.clients),
  locations: clone(seed.locations),
  departments: clone(seed.departments),
  clientContacts: clone(seed.clientContacts),
  senderIdentities: clone(seed.senderIdentities),
  rateCardLines: clone(seed.rateCardLines),
  contracts: clone(seed.contracts),
  windowConfigs: clone(seed.windowConfigs),
  requisitions: clone(seed.requisitions),
  shiftLines: clone(seed.shiftLines),
  inboundRecords: clone(seed.inboundRecords),
  duplicatePairs: clone(seed.duplicatePairs) as Array<Omit<(typeof seed.duplicatePairs)[number], 'state'> & { state: 'suspected' | 'merged' | 'distinct' }>,
  candidates: clone(seed.candidates),
  verificationCases: clone(seed.verificationCases),
  weightSets: clone(seed.weightSets),
  rankedSets: clone(seed.rankedSets),
  shortlists: clone(seed.shortlists),
  interviews: clone(seed.interviews),
  selectionDecisions: clone(seed.selectionDecisions),
  offers: clone(seed.offers),
  placements: clone(seed.placements),
  attendance: clone(seed.attendance),
  timesheets: clone(seed.timesheets),
  billingTriggers: clone(seed.billingTriggers),
  invoices: clone(seed.invoices),
  receivables: clone(seed.receivables),
  segments: clone(seed.segments),
  cadenceRuns: clone(seed.cadenceRuns),
  availabilityResponses: clone(seed.availabilityResponses),
  voiceCalls: clone(seed.voiceCalls),
  templates: clone(seed.templates),
  messages: clone(seed.messages),
  linkTypes: clone(seed.linkTypes),
  clientLinks: clone(seed.clientLinks),
  auditEntries: clone(seed.auditEntries),
  jobRuns: clone(seed.jobRuns),
  registries: clone(seed.registries),
  openDecisions: clone(seed.openDecisions),
  associateProfiles: clone(seed.associateProfiles),
  workforceRequests: clone(seed.workforceRequests),
  payrollCycles: clone(seed.payrollCycles),
}

export const charts = {
  funnel: seed.funnelData,
  fillSeries: seed.fillSeries,
  timeToFillDistribution: seed.timeToFillDistribution,
  survivalCurve: seed.survivalCurve,
  stageLoss: seed.stageLoss,
  channelPerformance: seed.channelPerformance,
  recruiterPerformance: seed.recruiterPerformance,
  rateVariance: seed.rateVariance,
}

export const { iso, dateOnly, TODAY } = seed

/* ---- lookups used everywhere ---- */
export const lookup = {
  client: (id?: string) => db.clients.find((c) => c.id === id),
  clientName: (id?: string) => db.clients.find((c) => c.id === id)?.tradingName ?? '—',
  location: (id?: string) => db.locations.find((l) => l.id === id),
  locationName: (id?: string) => db.locations.find((l) => l.id === id)?.name ?? '—',
  department: (id?: string) => db.departments.find((d) => d.id === id),
  user: (id?: string) => db.users.find((u) => u.id === id),
  userName: (id?: string) => db.users.find((u) => u.id === id)?.fullName ?? '—',
  candidate: (id?: string) => db.candidates.find((c) => c.id === id),
  candidateName: (id?: string) => db.candidates.find((c) => c.id === id)?.fullName ?? '—',
  requisition: (id?: string) => db.requisitions.find((r) => r.id === id),
  contact: (id?: string) => db.clientContacts.find((c) => c.id === id),
  contract: (clientId?: string) => db.contracts.find((c) => c.clientId === clientId),
  windowConfig: (clientId?: string) => db.windowConfigs.find((w) => w.clientId === clientId),
}

/* ---- generic helpers ---- */
let seq = 9000
const nextId = (p: string) => `${p}-${++seq}`
const nowIso = () => new Date().toISOString()

function audit(entityType: string, entityId: string, action: string, summary: string, reason?: string) {
  db.auditEntries.unshift({
    id: nextId('aud'),
    entityType,
    entityId,
    action,
    actorLabel: currentUser().fullName,
    actorType: 'staff',
    occurredAt: nowIso(),
    summary,
    reason,
  })
}

/* ---- session ---- */
const SESSION_KEY = 'apollo.session'
export interface Session { userId: string; roles: T.RoleCode[]; realm: 'staff' | 'candidate' | 'client_user' }

export function getSession(): Session | null {
  try { const v = localStorage.getItem(SESSION_KEY); return v ? JSON.parse(v) : null } catch { return null }
}
export function setSession(s: Session | null) {
  if (s) localStorage.setItem(SESSION_KEY, JSON.stringify(s))
  else localStorage.removeItem(SESSION_KEY)
}
export function currentUser(): T.User {
  const s = getSession()
  return db.users.find((u) => u.id === s?.userId) ?? db.users[0]
}

export const DEMO_LOGINS = [
  { email: 'priya.nair@apollogwd.in', password: 'demo1234', label: 'Fulfilment lead', hint: 'Board, allocation, trial dashboard — the widest operational view' },
  { email: 'rakesh.iyer@apollogwd.in', password: 'demo1234', label: 'Recruiter (site-resident)', hint: 'Requisitions, search, shortlists, interviews' },
  { email: 'deepa.menon@apollogwd.in', password: 'demo1234', label: 'Verification', hint: 'Verification queue, pendency, document review' },
  { email: 'nisha.bhatt@apollogwd.in', password: 'demo1234', label: 'Finance', hint: 'Invoices, billing evidence, receivables, timesheets — no recruiter permissions' },
  { email: 'suman.reddy@apollogwd.in', password: 'demo1234', label: 'Business development', hint: 'Clients, contracts, rate cards, link recipients' },
  { email: 'tamajit.m@apollogwd.in', password: 'demo1234', label: 'Platform administrator', hint: 'Settings, channels, templates, weights, registries, jobs' },
]

export async function login(email: string, password: string): Promise<T.User> {
  await wait()
  const u = db.users.find((x) => x.email.toLowerCase() === email.trim().toLowerCase())
  if (!u) throw new Error('No account matches that email address.')
  if (password !== 'demo1234') throw new Error('That password is not right. Use demo1234.')
  setSession({ userId: u.id, roles: u.roles, realm: 'staff' })
  return u
}

export async function logout() { setSession(null) }

/* ---- reads ---- */
export const api = {
  async board(filters: { status?: string; clientId?: string; category?: string; ownerId?: string; unallocated?: boolean; q?: string } = {}) {
    await wait()
    return db.requisitions
      .filter((r) => (filters.status ? r.status === filters.status : r.status !== 'closed'))
      .filter((r) => (filters.clientId ? r.clientId === filters.clientId : true))
      .filter((r) => (filters.category ? r.category === filters.category : true))
      .filter((r) => (filters.ownerId ? r.ownerId === filters.ownerId : true))
      .filter((r) => (filters.unallocated ? r.allocatedRecruiterIds.length === 0 : true))
      .filter((r) => (filters.q ? `${r.reference} ${r.roleTitle} ${lookup.clientName(r.clientId)}`.toLowerCase().includes(filters.q.toLowerCase()) : true))
      .sort((a, b) => b.daysAged - a.daysAged)
  },
  async requisition(id: string) { await wait(); return db.requisitions.find((r) => r.id === id) ?? null },
  async requisitions() { await wait(); return db.requisitions },
  async shiftLines(reqId: string) { await wait(); return db.shiftLines.filter((s) => s.requisitionId === reqId) },
  async inbound(filters: { channel?: string; state?: string } = {}) {
    await wait()
    return db.inboundRecords
      .filter((r) => (filters.channel ? r.channel === filters.channel : true))
      .filter((r) => (filters.state ? r.state === filters.state : true))
      .sort((a, b) => (a.receivedAt < b.receivedAt ? 1 : -1))
  },
  async duplicates() { await wait(); return db.duplicatePairs },
  async candidates(filters: { category?: string; base?: string; state?: string; q?: string; includeRetained?: boolean } = {}) {
    await wait()
    return db.candidates
      .filter((c) => (filters.includeRetained ? true : !c.isRetainedPool))
      .filter((c) => (filters.category ? c.category === filters.category : true))
      .filter((c) => (filters.base ? c.bases.includes(filters.base as T.SupplyBase) : true))
      .filter((c) => (filters.state ? c.profileState === filters.state : true))
      .filter((c) => (filters.q ? `${c.fullName} ${c.reference} ${c.city} ${Object.values(c.attributes).join(' ')}`.toLowerCase().includes(filters.q.toLowerCase()) : true))
  },
  async candidate(id: string) { await wait(); return db.candidates.find((c) => c.id === id) ?? null },
  async verificationQueue(filters: { checkType?: string; category?: string; pendency?: string } = {}) {
    await wait()
    return db.verificationCases
      .filter((v) => v.state !== 'resolved')
      .filter((v) => (filters.checkType ? v.checkType === filters.checkType : true))
      .filter((v) => (filters.pendency ? v.pendencyCause === filters.pendency : true))
      .filter((v) => (filters.category ? lookup.candidate(v.candidateId)?.category === filters.category : true))
  },
  async verificationFor(candidateId: string) { await wait(); return db.verificationCases.filter((v) => v.candidateId === candidateId) },
  async rankedSet(reqId: string) { await wait(); return db.rankedSets.find((r) => r.requisitionId === reqId) ?? null },
  async shortlist(reqId: string) { await wait(); return db.shortlists.find((s) => s.requisitionId === reqId) ?? null },
  async shortlists() { await wait(); return db.shortlists },
  async interviews(filters: { state?: string; recruiterId?: string } = {}) {
    await wait()
    return db.interviews
      .filter((i) => (filters.state ? i.state === filters.state : true))
      .filter((i) => (filters.recruiterId ? i.recruiterId === filters.recruiterId : true))
  },
  async offers(filters: { state?: string } = {}) { await wait(); return db.offers.filter((o) => (filters.state ? o.state === filters.state : true)) },
  async placements(filters: { state?: string; clientId?: string } = {}) {
    await wait()
    return db.placements
      .filter((p) => (filters.state ? p.state === filters.state : true))
      .filter((p) => (filters.clientId ? p.clientId === filters.clientId : true))
  },
  async placement(id: string) { await wait(); return db.placements.find((p) => p.id === id) ?? null },
  async attendance(filters: { state?: string; clientId?: string; date?: string } = {}) {
    await wait()
    return db.attendance
      .filter((a) => (filters.state ? a.state === filters.state : true))
      .filter((a) => (filters.clientId ? a.clientId === filters.clientId : true))
      .filter((a) => (filters.date ? a.shiftDate === filters.date : true))
      .sort((a, b) => (a.shiftDate < b.shiftDate ? 1 : -1))
  },
  async timesheets(filters: { state?: string } = {}) { await wait(); return db.timesheets.filter((t) => (filters.state ? t.state === filters.state : true)) },
  async timesheet(id: string) { await wait(); return db.timesheets.find((t) => t.id === id) ?? null },
  async invoices(filters: { type?: string; state?: string; clientId?: string } = {}) {
    await wait()
    return db.invoices
      .filter((i) => (filters.type ? i.invoiceType === filters.type : true))
      .filter((i) => (filters.state ? i.state === filters.state : true))
      .filter((i) => (filters.clientId ? i.clientId === filters.clientId : true))
  },
  async invoice(id: string) { await wait(); return db.invoices.find((i) => i.id === id) ?? null },
  async billingTriggers() { await wait(); return db.billingTriggers },
  async receivables() { await wait(); return db.receivables },
  async clients() { await wait(); return db.clients },
  async client(id: string) { await wait(); return db.clients.find((c) => c.id === id) ?? null },
  async contracts() { await wait(); return db.contracts },
  async contract(id: string) { await wait(); return db.contracts.find((c) => c.id === id) ?? null },
  async links(filters: { type?: string; state?: string } = {}) {
    await wait()
    return db.clientLinks
      .filter((l) => (filters.type ? l.linkTypeCode === filters.type : true))
      .filter((l) => (filters.state ? l.state === filters.state : true))
      .sort((a, b) => (a.issuedAt < b.issuedAt ? 1 : -1))
  },
  async linkByToken(token: string) { await wait(); return db.clientLinks.find((l) => l.token === token) ?? null },
  async segments() { await wait(); return db.segments },
  async cadenceRuns() { await wait(); return db.cadenceRuns },
  async availabilityResponses(filters: { state?: string } = {}) { await wait(); return db.availabilityResponses.filter((a) => (filters.state ? a.state === filters.state : true)) },
  async voiceCalls() { await wait(); return db.voiceCalls },
  async messages(filters: { channel?: string; status?: string; cause?: string } = {}) {
    await wait()
    return db.messages
      .filter((m) => (filters.channel ? m.channel === filters.channel : true))
      .filter((m) => (filters.status ? m.status === filters.status : true))
      .filter((m) => (filters.cause ? m.cause === filters.cause : true))
      .sort((a, b) => (a.queuedAt < b.queuedAt ? 1 : -1))
  },
  async templates() { await wait(); return db.templates },
  async audit(entityType: string, entityId: string) {
    await wait()
    return db.auditEntries.filter((a) => a.entityType === entityType && a.entityId === entityId).sort((a, b) => (a.occurredAt < b.occurredAt ? 1 : -1))
  },
  async users() { await wait(); return db.users },
  async jobRuns() { await wait(); return db.jobRuns },
  async registries() { await wait(); return db.registries },
  async openDecisions() { await wait(); return db.openDecisions },
  async associates() { await wait(); return db.associateProfiles },
  async workforceRequests() { await wait(); return db.workforceRequests },
  async payrollCycles() { await wait(); return db.payrollCycles },
  async weightSets() { await wait(); return db.weightSets },

  async summary() {
    await wait()
    const open = db.requisitions.filter((r) => !['closed', 'filled'].includes(r.status))
    return {
      openRequisitions: open.length,
      unallocated: open.filter((r) => r.allocatedRecruiterIds.length === 0).length,
      positionsOpen: open.reduce((a, r) => a + (r.positionsRequested - r.positionsFilled), 0),
      inboundToTriage: db.inboundRecords.filter((i) => ['unmatched', 'unparseable'].includes(i.state)).length,
      verificationPending: db.verificationCases.filter((v) => v.state !== 'resolved').length,
      day90Upcoming: db.placements.filter((p) => p.state === 'in_trial' && p.trialDay >= 75).length,
      timesheetsAwaiting: db.timesheets.filter((t) => t.state === 'sent_for_approval').length,
      invoicesRaised: db.invoices.length,
      receivableOpen: db.receivables.filter((r) => r.state !== 'settled').reduce((a, r) => a + (r.amountDue - r.amountSettled), 0),
      staleAvailability: db.candidates.filter((c) => c.availabilityConfidence < 0.35).length,
    }
  },
}

/* ---- mutations. Every one changes `db`, so the UI reflects it immediately. ---- */
export const actions = {
  async holdRequisition(id: string, reason: string) {
    await wait()
    const r = db.requisitions.find((x) => x.id === id)!
    r.status = 'on_hold'
    r.holdReason = reason
    r.transitions.push({ id: nextId('st'), from: 'in_fulfilment', to: 'on_hold', reason, actor: currentUser().fullName, occurredAt: nowIso() })
    audit('requisition', id, 'hold', `${currentUser().fullName} placed the requisition on hold — the aging clock stopped`, reason)
    return r
  },
  async releaseRequisition(id: string) {
    await wait()
    const r = db.requisitions.find((x) => x.id === id)!
    r.status = 'in_fulfilment'
    r.holdReason = undefined
    r.transitions.push({ id: nextId('st'), from: 'on_hold', to: 'in_fulfilment', actor: currentUser().fullName, occurredAt: nowIso() })
    audit('requisition', id, 'release', `${currentUser().fullName} released the hold — aging resumed from ${r.daysAged} days, not from zero`)
    return r
  },
  async closeRequisition(id: string, reason: string) {
    await wait()
    if (!reason) throw new Error('A close reason is required. Pick one from the configured list.')
    const r = db.requisitions.find((x) => x.id === id)!
    const from = r.status
    r.status = 'closed'
    r.closeReason = reason
    r.transitions.push({ id: nextId('st'), from, to: 'closed', reason, actor: currentUser().fullName, occurredAt: nowIso() })
    audit('requisition', id, 'close', `${currentUser().fullName} closed the requisition`, reason)
    return r
  },
  async setOwner(id: string, ownerId: string) {
    await wait()
    const r = db.requisitions.find((x) => x.id === id)!
    r.ownerId = ownerId
    if (r.status === 'open') r.status = 'in_fulfilment'
    audit('requisition', id, 'set_owner', `${currentUser().fullName} set ${lookup.userName(ownerId)} as the requisition owner`)
    return r
  },
  async allocate(id: string, recruiterId: string) {
    await wait()
    const r = db.requisitions.find((x) => x.id === id)!
    if (!r.allocatedRecruiterIds.includes(recruiterId)) r.allocatedRecruiterIds.push(recruiterId)
    r.allocations.push({ id: nextId('alc'), recruiterId, allocatedAt: nowIso(), allocatedBy: currentUser().id })
    audit('requisition', id, 'allocate', `${currentUser().fullName} allocated ${lookup.userName(recruiterId)} — recorded from the morning call, not computed`)
    return r
  },
  async deallocate(id: string, recruiterId: string) {
    await wait()
    const r = db.requisitions.find((x) => x.id === id)!
    r.allocatedRecruiterIds = r.allocatedRecruiterIds.filter((x) => x !== recruiterId)
    const a = r.allocations.find((x) => x.recruiterId === recruiterId && !x.removedAt)
    if (a) a.removedAt = nowIso()
    audit('requisition', id, 'deallocate', `${currentUser().fullName} removed ${lookup.userName(recruiterId)} — the historical allocation is preserved`)
    return r
  },
  async createRequisition(input: Partial<T.Requisition>) {
    await wait()
    const idx = db.requisitions.length + 1
    const missing: string[] = []
    if (!input.rateReference) missing.push('rate reference')
    const r: T.Requisition = {
      id: nextId('req'),
      reference: `REQ-2026-${String(400 + idx * 7).padStart(6, '0')}`,
      clientId: input.clientId!,
      locationId: input.locationId!,
      departmentId: input.departmentId,
      serviceLine: input.serviceLine ?? 'permanent',
      category: input.category ?? 'nurse',
      careSetting: lookup.client(input.clientId)?.careSetting ?? 'hospital',
      roleTitle: input.roleTitle ?? 'Staff Nurse',
      status: missing.length ? 'incomplete' : 'open',
      positionsRequested: input.positionsRequested ?? 1,
      positionsFilled: 0,
      missingFields: missing,
      completeness: missing.length ? 75 : 100,
      firstCompleteAt: missing.length ? undefined : nowIso(),
      daysAged: 0,
      heldDays: 0,
      ownerId: input.ownerId,
      allocatedRecruiterIds: [],
      sourceChannel: input.sourceChannel ?? 'verbal',
      rateMatched: true,
      rateReference: input.rateReference ?? '',
      attributes: input.attributes ?? {},
      targetJoinDate: input.targetJoinDate,
      startDate: input.startDate,
      createdAt: nowIso(),
      createdBy: currentUser().fullName,
      versions: [{ version: 1, changedFields: [], changeSource: 'manual', createdAt: nowIso(), createdBy: currentUser().fullName }],
      transitions: [{ id: nextId('st'), from: null, to: missing.length ? 'incomplete' : 'open', actor: currentUser().fullName, occurredAt: nowIso() }],
      allocations: [],
    }
    db.requisitions.unshift(r)
    audit('requisition', r.id, 'created', `${currentUser().fullName} created the requisition${input.sourceChannel === 'verbal' ? ' from verbal capture on site' : ''}`)
    return r
  },
  async linkSender(inboundId: string, clientId: string) {
    await wait()
    const rec = db.inboundRecords.find((r) => r.id === inboundId)!
    rec.clientId = clientId
    rec.senderName = lookup.clientName(clientId)
    rec.state = 'identified'
    db.senderIdentities.push({ id: nextId('snd'), clientId, identityType: rec.channel.startsWith('whatsapp') ? 'whatsapp' : 'email', identityValue: rec.senderRaw, isActive: true })
    audit('inbound', inboundId, 'link_sender', `${currentUser().fullName} linked ${rec.senderRaw} to ${lookup.clientName(clientId)} — the next send from this sender resolves automatically`)
    return rec
  },
  async escalateToBd(inboundId: string) {
    await wait()
    const rec = db.inboundRecords.find((r) => r.id === inboundId)!
    audit('inbound', inboundId, 'escalate', `${currentUser().fullName} escalated to business development — the record stays unmatched with its payload intact`)
    return rec
  },
  async reclassify(inboundId: string, intent: 'demand' | 'candidate_response') {
    await wait()
    const rec = db.inboundRecords.find((r) => r.id === inboundId)!
    const prev = rec.intentSet
    rec.intentSet = intent
    audit('inbound', inboundId, 'reclassify', `${currentUser().fullName} reclassified from ${prev} to ${intent} — no re-ingestion`)
    return rec
  },
  async convertToRequisition(inboundId: string) {
    await wait()
    const rec = db.inboundRecords.find((r) => r.id === inboundId)!
    rec.state = 'consumed'
    const r = await actions.createRequisition({ clientId: rec.clientId!, locationId: db.locations.find((l) => l.clientId === rec.clientId)!.id, sourceChannel: rec.channel, roleTitle: 'Staff Nurse', positionsRequested: 2, rateReference: 'Staff Nurse · Main', category: 'nurse' })
    rec.requisitionId = r.id
    rec.consumedBy = `requisition:${r.id}`
    return r
  },
  async resolveDuplicate(pairId: string, decision: 'merged' | 'distinct') {
    await wait()
    const p = db.duplicatePairs.find((x) => x.id === pairId)!
    p.state = decision
    audit('requisition', p.aId, 'duplicate_decision', `${currentUser().fullName} marked the pair as ${decision === 'merged' ? 'the same requirement — merged onto the first' : 'different requirements — both kept'}`)
    return p
  },
  async overrideRank(reqId: string, candidateId: string, toRank: number, reason: string) {
    await wait()
    if (!reason) throw new Error('An override requires a reason, so override patterns stay analysable.')
    const rs = db.rankedSets.find((r) => r.requisitionId === reqId)!
    const e = rs.entries.find((x) => x.candidateId === candidateId)!
    const from = e.rank
    rs.entries.forEach((x) => { if (x.candidateId !== candidateId && x.rank >= toRank && x.rank < from) x.rank += 1 })
    e.rank = toRank
    e.overridden = { fromRank: from, toRank, reason, by: currentUser().fullName }
    rs.entries.sort((a, b) => a.rank - b.rank)
    audit('requisition', reqId, 'rank_override', `${currentUser().fullName} moved ${lookup.candidateName(candidateId)} from rank ${from} to ${toRank}`, reason)
    return rs
  },
  async regenerateRanking(reqId: string) {
    await wait()
    const rs = db.rankedSets.find((r) => r.requisitionId === reqId)
    if (rs) { rs.state = 'current'; rs.staleReason = undefined; rs.generatedAt = nowIso() }
    audit('requisition', reqId, 'rank_regenerate', `${currentUser().fullName} regenerated the ranked set — the previous set stays retrievable for audit`)
    return rs
  },
  async addToShortlist(reqId: string, candidateId: string, from: 'ranked_set' | 'search') {
    await wait()
    let sl = db.shortlists.find((s) => s.requisitionId === reqId)
    if (!sl) { sl = { id: nextId('shl'), requisitionId: reqId, state: 'draft', entries: [] }; db.shortlists.push(sl) }
    if (!sl.entries.some((e) => e.candidateId === candidateId)) sl.entries.push({ candidateId, position: sl.entries.length + 1, addedFrom: from })
    return sl
  },
  async removeFromShortlist(reqId: string, candidateId: string) {
    await wait()
    const sl = db.shortlists.find((s) => s.requisitionId === reqId)!
    sl.entries = sl.entries.filter((e) => e.candidateId !== candidateId).map((e, i) => ({ ...e, position: i + 1 }))
    return sl
  },
  async submitShortlist(reqId: string, recipientId: string) {
    await wait()
    const sl = db.shortlists.find((s) => s.requisitionId === reqId)!
    const req = db.requisitions.find((r) => r.id === reqId)!
    sl.state = 'awaiting_client'
    sl.submittedAt = nowIso()
    sl.submittedBy = currentUser().fullName
    const link: T.ClientLink = {
      id: nextId('lnk'), token: `sl-${Math.floor(1000 + Math.random() * 8999)}`, linkTypeCode: 'shortlist_response',
      clientId: req.clientId, recipientId, subjectType: 'shortlist', subjectId: sl.id, state: 'sent',
      issuedAt: nowIso(), sentAt: nowIso(), expiresAt: new Date(Date.now() + 7 * 86400000).toISOString(),
    }
    db.clientLinks.unshift(link)
    sl.clientLinkId = link.id
    audit('requisition', reqId, 'shortlist_submitted', `${currentUser().fullName} submitted ${sl.entries.length} candidates — a tokenised link was issued to ${lookup.contact(recipientId)?.fullName}`)
    return { shortlist: sl, link }
  },
  async recordDecision(reqId: string, candidateId: string, decision: 'accepted' | 'held' | 'rejected', reasonCode?: string) {
    await wait()
    if (decision === 'rejected' && !reasonCode) throw new Error('A rejection requires a structured reason from the configured taxonomy. Free text alone is rejected.')
    const d: T.SelectionDecision = { id: nextId('sel'), requisitionId: reqId, candidateId, decision, reasonCode, decidedBy: currentUser().fullName, decidedAt: nowIso() }
    db.selectionDecisions.unshift(d)
    audit('requisition', reqId, 'decision', `${currentUser().fullName} recorded ${decision} for ${lookup.candidateName(candidateId)}${decision === 'rejected' ? ' — the reason writes back into ranking asynchronously' : ''}`, reasonCode)
    return d
  },
  async proposeInterview(reqId: string, candidateId: string, slots: string[]) {
    await wait()
    const iv: T.Interview = { id: nextId('int'), requisitionId: reqId, candidateId, state: 'proposed', format: 'in_person', rescheduleCount: 0, recruiterId: currentUser().id, scheduledStart: slots[0] }
    db.interviews.unshift(iv)
    audit('requisition', reqId, 'interview_proposed', `${currentUser().fullName} proposed ${slots.length} slots to ${lookup.candidateName(candidateId)} and the client — the client confirms through a tokenised link, with no login`)
    return iv
  },
  async cancelInterview(id: string, reason: string) {
    await wait()
    if (!reason) throw new Error('Cancellation requires a reason from the configurable taxonomy.')
    const iv = db.interviews.find((x) => x.id === id)!
    iv.state = 'cancelled'
    iv.cancellationReason = reason
    audit('requisition', iv.requisitionId, 'interview_cancelled', `${currentUser().fullName} cancelled the interview — the candidate returns to the shortlist and the requisition aging clock is unaffected`, reason)
    return iv
  },
  async submitFeedback(id: string, ratings: Record<string, number>, comments: string) {
    await wait()
    const iv = db.interviews.find((x) => x.id === id)!
    iv.state = 'feedback_recorded'
    iv.feedback = { ratings, comments, submittedAt: nowIso(), source: 'apollo' }
    return iv
  },
  async sendOffer(id: string) {
    await wait()
    const o = db.offers.find((x) => x.id === id)!
    o.state = 'sent'
    o.sentAt = nowIso()
    audit('requisition', o.requisitionId, 'offer_sent', `${currentUser().fullName} sent the offer over WhatsApp, with email as the alternative`)
    return o
  },
  async createOffer(reqId: string, candidateId: string, ctc: number) {
    await wait()
    const o: T.Offer = { id: nextId('ofr'), reference: `OFR-2026-${Math.floor(200 + Math.random() * 799)}`, requisitionId: reqId, candidateId, state: 'generated', ctc, placementFeePct: 5.5, contractVersion: 1, expiresAt: new Date(Date.now() + 7 * 86400000).toISOString(), templateName: 'Tamil Nadu · Staff Nurse · v3' }
    db.offers.unshift(o)
    audit('requisition', reqId, 'offer_created', `${currentUser().fullName} generated an offer for ${lookup.candidateName(candidateId)} at ₹${ctc.toLocaleString('en-IN')}`)
    return o
  },
  async confirmJoining(placementId: string, joiningDate: string) {
    await wait()
    const p = db.placements.find((x) => x.id === placementId)!
    if (p.privileging?.state === 'requested') throw new Error('A doctor placement cannot be confirmed as joined until privileging is recorded as granted.')
    p.state = 'in_trial'
    p.joiningDate = joiningDate
    p.trialDay = 0
    audit('placement', placementId, 'joined', `${currentUser().fullName} confirmed joining on ${joiningDate} — the 90-day clock started and the trial events scheduled themselves`)
    return p
  },
  async grantPrivileging(placementId: string, from: string) {
    await wait()
    const p = db.placements.find((x) => x.id === placementId)!
    p.privileging = { state: 'granted', grantedFrom: from }
    audit('placement', placementId, 'privileging_granted', `${currentUser().fullName} recorded privileging granted from ${from} — council registration does not satisfy this step`)
    return p
  },
  async recordDropOut(placementId: string, kind: 'did_not_join' | 'left_early', reason: string) {
    await wait()
    if (!reason) throw new Error('A drop-out requires a reason — it feeds the trial survival report.')
    const p = db.placements.find((x) => x.id === placementId)!
    p.state = 'dropped_out'
    p.dropOut = { kind, reason, occurredOn: new Date().toISOString().slice(0, 10) }
    const r = db.requisitions.find((x) => x.id === p.requisitionId)
    if (r && r.positionsFilled > 0) { r.positionsFilled -= 1; if (r.status === 'filled') r.status = 'in_fulfilment' }
    audit('placement', placementId, 'drop_out', `${currentUser().fullName} recorded a drop-out — the position returned to open on ${r?.reference ?? 'the requisition'}, and no retention record means no permanent invoice`, reason)
    return p
  },
  async resolveAttendanceException(id: string, resolution: string, reason: string) {
    await wait()
    if (!reason) throw new Error('Resolution requires a reason — it changes billable hours and is audited.')
    const a = db.attendance.find((x) => x.id === id)!
    a.state = 'resolved'
    a.correctionReason = reason
    a.hours = resolution === 'full_shift' ? 8 : resolution === 'half_shift' ? 4 : 0
    audit('attendance', id, 'resolved', `${currentUser().fullName} resolved the exception as ${resolution.replace(/_/g, ' ')}`, reason)
    return a
  },
  async bulkResolveExceptions(ids: string[], reason: string) {
    await wait()
    ids.forEach((id) => { const a = db.attendance.find((x) => x.id === id); if (a) { a.state = 'resolved'; a.correctionReason = reason; a.hours = 8 } })
    audit('attendance', 'bulk', 'bulk_resolved', `${currentUser().fullName} bulk-resolved ${ids.length} exceptions from a systemic cause`, reason)
    return ids.length
  },
  async sendTimesheetForApproval(id: string, recipientId: string) {
    await wait()
    const t = db.timesheets.find((x) => x.id === id)!
    if (t.hasUnresolvedExceptions) throw new Error('This timesheet has unresolved exceptions. Resolve them before sending it for approval.')
    t.state = 'sent_for_approval'
    t.sentForApprovalAt = nowIso()
    const link: T.ClientLink = { id: nextId('lnk'), token: `ts-${Math.floor(3000 + Math.random() * 999)}`, linkTypeCode: 'timesheet_approval', clientId: t.clientId, recipientId, subjectType: 'timesheet', subjectId: t.id, state: 'sent', issuedAt: nowIso(), sentAt: nowIso(), expiresAt: new Date(Date.now() + 10 * 86400000).toISOString() }
    db.clientLinks.unshift(link)
    t.clientLinkId = link.id
    audit('timesheet', id, 'sent_for_approval', `${currentUser().fullName} sent the timesheet for client approval — the ${t.approvalWindowDays}-day deemed-approval countdown starts now`)
    return { timesheet: t, link }
  },
  async raiseInvoice(triggerId: string) {
    await wait()
    const trg = db.billingTriggers.find((b) => b.id === triggerId)!
    if (trg.state === 'consumed') throw new Error('A duplicate trigger cannot produce a second invoice for the same placement.')
    const perm = trg.triggerType === 'retention_day_90'
    const p = perm ? db.placements.find((x) => x.id === trg.placementId) : undefined
    const t = !perm ? db.timesheets.find((x) => x.id === trg.timesheetId) : undefined
    const subtotal = perm ? Math.round((p!.ctc * 5.5) / 100) : t!.totalValue
    const tax = Math.round(subtotal * 0.18)
    const inv: T.Invoice = {
      id: nextId('inv'), reference: `INV-2026-${String(200 + db.invoices.length).padStart(6, '0')}`,
      invoiceType: perm ? 'permanent_placement' : 'shift', billingTriggerId: triggerId, clientId: trg.clientId,
      contractVersion: trg.contractVersion, periodStart: t?.periodStart, periodEnd: t?.periodEnd,
      subtotal, tax, total: subtotal + tax, state: 'raised', raisedAt: nowIso(),
      lines: perm ? [{ id: nextId('ivl'), description: `Permanent placement fee — ${lookup.candidateName(p!.candidateId)}`, candidateId: p!.candidateId, quantity: 1, unitRate: subtotal, amount: subtotal, basis: `5.5% of CTC ₹${p!.ctc.toLocaleString('en-IN')}` }] : t!.lines.slice(0, 6).map((l) => ({ id: nextId('ivl'), description: `Shift — ${lookup.candidateName(l.candidateId)} · ${l.shiftDate}`, candidateId: l.candidateId, quantity: l.hours, unitRate: Math.round(l.rate / 8), amount: l.value, basis: `${l.hours}h` })),
    }
    db.invoices.unshift(inv)
    db.receivables.unshift({ id: nextId('rcv'), invoiceId: inv.id, clientId: inv.clientId, amountDue: inv.total, amountSettled: 0, dueDate: new Date(Date.now() + 45 * 86400000).toISOString().slice(0, 10), state: 'open', daysOverdue: 0 })
    trg.state = 'consumed'
    if (t) t.state = 'invoiced'
    audit('invoice', inv.id, 'raised', `${currentUser().fullName} raised ${inv.reference} against the ${perm ? 'day-90 retention record' : 'approved timesheet'} — the receivable is now open`)
    return inv
  },
  async reviewResponse(id: string, decision: 'accept' | 'correct' | 'reject', correction?: string) {
    await wait()
    const r = db.availabilityResponses.find((x) => x.id === id)!
    r.state = decision === 'reject' ? 'rejected' : 'confirmed'
    if (decision === 'correct' && correction) r.interpreted = correction
    if (decision !== 'reject') {
      const c = db.candidates.find((x) => x.id === r.candidateId)
      if (c) { c.availabilityConfidence = 1; c.availabilityLastConfirmedAt = nowIso() }
    }
    audit('candidate', r.candidateId, 'availability_reviewed', `${currentUser().fullName} ${decision === 'accept' ? 'accepted' : decision === 'correct' ? 'corrected' : 'rejected'} the parsed reading${decision !== 'reject' ? ' — confidence reset to full, exactly as a structured response would' : ''}`)
    return r
  },
  async toggleSegment(id: string, enabled: boolean) {
    await wait()
    const s = db.segments.find((x) => x.id === id)!
    s.isEnabled = enabled
    audit('segment', id, enabled ? 'enabled' : 'disabled', `${currentUser().fullName} ${enabled ? 'enabled' : 'disabled'} the ${s.name} cadence${enabled ? ` — projected ${s.projectedMonthlyMessages.toLocaleString('en-IN')} messages/month` : ' — selection stops, history is kept'}`)
    return s
  },
  async overrideVerification(caseId: string, outcome: T.TrafficLight, reason: string) {
    await wait()
    if (!reason) throw new Error('A manual override requires a reason and is written to the audit trail.')
    const v = db.verificationCases.find((x) => x.id === caseId)!
    v.state = 'resolved'
    v.outcome = outcome
    v.overridden = true
    v.overrideReason = reason
    v.resolvedAt = nowIso()
    audit('candidate', v.candidateId, 'verification_override', `${currentUser().fullName} overrode ${v.checkType} to ${outcome}`, reason)
    return v
  },
  async rerunCheck(caseId: string) {
    await wait()
    const v = db.verificationCases.find((x) => x.id === caseId)!
    v.state = 'awaiting_registry'
    v.pendencyCause = 'registry'
    v.pendencySince = nowIso()
    audit('candidate', v.candidateId, 'verification_rerun', `${currentUser().fullName} re-ran ${v.checkType} through the adapter interface`)
    return v
  },
  async reviewDocument(candidateId: string, docId: string, decision: 'accept' | 'reject', reason?: string) {
    await wait()
    if (decision === 'reject' && !reason) throw new Error('Rejecting a document requires a reason — it goes back to the candidate.')
    const c = db.candidates.find((x) => x.id === candidateId)!
    const d = c.documents.find((x) => x.id === docId)!
    d.reviewState = decision === 'accept' ? 'accepted' : 'rejected'
    d.rejectionReason = reason
    audit('candidate', candidateId, 'document_review', `${currentUser().fullName} ${decision === 'accept' ? 'accepted' : 'rejected'} ${d.documentType}`, reason)
    return d
  },
  async approveWorkforceRequest(id: string, approve: boolean, reason?: string) {
    await wait()
    const r = db.workforceRequests.find((x) => x.id === id)!
    if (r.raisedBy === currentUser().fullName) throw new Error('A request cannot be approved by the person who raised it.')
    r.state = approve ? 'approved' : 'rejected'
    r.approvedBy = approve ? currentUser().fullName : undefined
    r.rejectedReason = approve ? undefined : reason
    return r
  },
  async requeueJob(id: string) {
    await wait()
    const j = db.jobRuns.find((x) => x.id === id)!
    j.status = 'enqueued'
    j.attempt = 1
    j.error = undefined
    return j
  },
  async setRegistryMode(code: string, mode: 'api' | 'manual' | 'disabled') {
    await wait()
    const r = db.registries.find((x) => x.code === code)!
    r.mode = mode
    audit('registry', code, 'configured', `${currentUser().fullName} set ${r.name} to ${mode}${mode === 'disabled' ? ' — checks route to the manual fallback rather than failing' : ''}`)
    return r
  },
  /* ---- client link surfaces (public, no account) ---- */
  async answerLink(token: string, payload: Record<string, unknown>) {
    await wait()
    const l = db.clientLinks.find((x) => x.token === token)!
    if (l.state === 'answered') return { link: l, duplicate: true }
    l.state = 'answered'
    l.answeredAt = nowIso()
    if (l.subjectType === 'timesheet') {
      const t = db.timesheets.find((x) => x.id === l.subjectId)
      if (t) { t.state = payload.decision === 'query' ? 'queried' : 'approved'; t.approvedAt = nowIso(); t.approvedByRecipient = lookup.contact(l.recipientId)?.fullName }
    }
    if (l.subjectType === 'shortlist') {
      const s = db.shortlists.find((x) => x.id === l.subjectId)
      if (s) {
        s.state = 'responded'
        const responses = payload.responses as Record<string, { response: string; reason?: string }>
        s.entries.forEach((e) => { const r = responses?.[e.candidateId]; if (r) { e.clientResponse = r.response as ShortlistResponse; e.clientReason = r.reason; e.respondedAt = nowIso() } })
      }
    }
    if (l.subjectType === 'placement' && l.linkTypeCode === 'day_90_retention') {
      const p = db.placements.find((x) => x.id === l.subjectId)
      if (p) {
        p.state = payload.stillThere ? 'trial_survived' : 'trial_ended'
        if (payload.stillThere) {
          p.retentionRecord = { id: nextId('ret'), outcome: 'retained', basis: 'acknowledged', recipientName: lookup.contact(l.recipientId)?.fullName, acknowledgedAt: nowIso(), contractVersion: 1 }
          db.billingTriggers.unshift({ id: nextId('btr'), triggerType: 'retention_day_90', placementId: p.id, clientId: p.clientId, contractVersion: 1, basis: 'acknowledged', recipientName: p.retentionRecord.recipientName, state: 'confirmed', occurredAt: nowIso(), termsSnapshot: { permanentFeePct: 5.5, guaranteePeriodDays: 90, ctc: p.ctc } })
        }
      }
    }
    if (l.subjectType === 'placement' && l.linkTypeCode !== 'day_90_retention') {
      const p = db.placements.find((x) => x.id === l.subjectId)
      const day = l.linkTypeCode === 'day_30_check_in' ? 30 : 60
      const ev = p?.trialEvents.find((e) => e.dayOffset === day && e.audience === 'client')
      if (ev) { ev.state = 'answered'; ev.answers = payload as Record<string, string> }
    }
    db.auditEntries.unshift({ id: nextId('aud'), entityType: l.subjectType, entityId: l.subjectId, action: 'link_answered', actorLabel: lookup.contact(l.recipientId)?.fullName ?? 'Client contact', actorType: 'link', occurredAt: nowIso(), summary: `${lookup.contact(l.recipientId)?.fullName} answered the ${l.linkTypeCode.replace(/_/g, ' ')} link` })
    return { link: l, duplicate: false }
  },
}

type ShortlistResponse = 'accepted' | 'rejected' | 'interview_requested'

/* ---- candidate app (mobile) ---- */
const CAND_KEY = 'apollo.candidate'
export const APP_DEMO = { phone: '+91 99400 21188', otp: '445566', candidateId: 'cnd-001' }

export function currentCandidate(): T.Candidate {
  const id = localStorage.getItem(CAND_KEY) ?? APP_DEMO.candidateId
  return db.candidates.find((c) => c.id === id) ?? db.candidates[0]
}
export function setCandidateSession(id: string | null) {
  if (id) localStorage.setItem(CAND_KEY, id)
  else localStorage.removeItem(CAND_KEY)
}
export function hasCandidateSession() { return !!localStorage.getItem(CAND_KEY) }

export const appApi = {
  async requestOtp(phone: string) {
    await wait()
    if (phone.replace(/\D/g, '').length < 10) throw new Error('Enter a 10-digit mobile number.')
    return { sentTo: phone, via: 'SMS with WhatsApp fallback' }
  },
  async verifyOtp(code: string) {
    await wait()
    if (code.replace(/\D/g, '') !== APP_DEMO.otp) throw new Error('That code is not right. Use 445566.')
    setCandidateSession(APP_DEMO.candidateId)
    return currentCandidate()
  },
  async me() { await wait(); return currentCandidate() },
  async jobs(): Promise<T.AppJob[]> {
    await wait()
    const me = currentCandidate()
    return db.requisitions
      .filter((r) => r.serviceLine === 'permanent' && r.category === me.category && !['closed', 'filled'].includes(r.status))
      .slice(0, 8)
      .map((r) => ({
        id: r.id, requisitionId: r.id, roleTitle: r.roleTitle, clientName: lookup.clientName(r.clientId),
        location: lookup.location(r.locationId)?.city ?? '—', category: r.category,
        ctcRange: `₹${(3 + Math.round(Math.random() * 5))}–${(7 + Math.round(Math.random() * 6))} LPA`,
        postedAt: r.createdAt, applied: appliedJobs.has(r.id),
        description: `${lookup.clientName(r.clientId)} is hiring ${r.positionsRequested} ${r.roleTitle}${r.positionsRequested > 1 ? 's' : ''} for ${lookup.location(r.locationId)?.name}. ${r.attributes.specialty ? `${r.attributes.specialty} unit.` : ''}`,
        requirements: ['Valid council registration', `${2 + Math.round(Math.random() * 4)}+ years experience`, r.attributes.specialty ? `${r.attributes.specialty} exposure` : 'Ward experience', 'Aadhaar and PAN for verification'],
      }))
  },
  async shifts(): Promise<T.AppShift[]> {
    await wait()
    return db.shiftLines
      .filter((s) => s.state !== 'cancelled' && new Date(s.shiftDate) >= new Date(TODAY.getTime() - 86400000))
      .slice(0, 14)
      .map((s) => {
        const r = lookup.requisition(s.requisitionId)!
        return {
          id: s.id, shiftLineId: s.id, clientName: lookup.clientName(r.clientId),
          location: lookup.location(r.locationId)?.name ?? '—', date: s.shiftDate,
          startsAt: s.startsAt, endsAt: s.endsAt, rate: 1400 + Math.round(Math.random() * 900),
          distanceKm: Number((2 + Math.random() * 18).toFixed(1)),
          accepted: acceptedShifts.has(s.id), full: s.positionsFilled >= s.positionsRequested,
          visitAddress: s.visitAddress,
        }
      })
  },
  async applications(): Promise<T.AppApplication[]> {
    await wait()
    return [
      { id: 'app-1', jobTitle: 'ICU Nurse', clientName: 'Apollo Chennai', stage: 'interviewing', updatedAt: iso(-1), interview: { proposedSlots: [iso(2, 11), iso(2, 15), iso(3, 10)], confirmedSlot: confirmedSlot ?? undefined } },
      { id: 'app-2', jobTitle: 'Staff Nurse — NICU', clientName: 'Apollo Hyderabad', stage: 'offered', updatedAt: iso(-3), offer: { id: 'ofr-app-1', ctc: 620000, expiresAt: iso(5), accepted: offerAccepted } },
      { id: 'app-3', jobTitle: 'Dialysis Nurse', clientName: 'Fortis Bangalore', stage: 'shortlisted', updatedAt: iso(-5) },
      { id: 'app-4', jobTitle: 'Home Care Nurse', clientName: 'Portea Home Care', stage: 'rejected', updatedAt: iso(-12) },
    ]
  },
  async checkIns(): Promise<T.AppCheckIn[]> {
    await wait()
    return [...acceptedShifts].slice(0, 4).map((id, i) => {
      const s = db.shiftLines.find((x) => x.id === id)
      const r = s ? lookup.requisition(s.requisitionId) : undefined
      return {
        id: `chk-${i}`, shiftId: id, clientName: r ? lookup.clientName(r.clientId) : 'Apollo Chennai',
        location: r ? lookup.location(r.locationId)?.name ?? '—' : 'Apollo Chennai — Greams Road',
        date: s?.shiftDate ?? dateOnly(0), startsAt: s?.startsAt ?? '07:00', endsAt: s?.endsAt ?? '15:00',
        checkedInAt: checkInState[id]?.in, checkedOutAt: checkInState[id]?.out, pendingSync: checkInState[id]?.pending ?? false,
      }
    })
  },
  async applyToJob(id: string) { await wait(); appliedJobs.add(id); return true },
  async acceptShift(id: string) {
    await wait()
    const s = db.shiftLines.find((x) => x.id === id)!
    const clash = [...acceptedShifts].some((other) => { const o = db.shiftLines.find((x) => x.id === other); return o && o.shiftDate === s.shiftDate })
    if (clash) throw new Error('You already have a shift accepted that day. Decline it first.')
    acceptedShifts.add(id)
    return true
  },
  async declineShift(id: string) { await wait(); acceptedShifts.delete(id); return true },
  async checkIn(shiftId: string, offline: boolean) {
    await wait()
    const t = new Date().toTimeString().slice(0, 5)
    checkInState[shiftId] = { ...checkInState[shiftId], in: t, pending: offline }
    return checkInState[shiftId]
  },
  async checkOut(shiftId: string, offline: boolean) {
    await wait()
    const t = new Date().toTimeString().slice(0, 5)
    checkInState[shiftId] = { ...checkInState[shiftId], out: t, pending: offline }
    return checkInState[shiftId]
  },
  async syncOffline() {
    await wait()
    Object.keys(checkInState).forEach((k) => { checkInState[k].pending = false })
    return true
  },
  async confirmInterview(slot: string) { await wait(); confirmedSlot = slot; return slot },
  async acceptOffer() { await wait(); offerAccepted = true; return true },
  async setAvailability(payload: string) {
    await wait()
    const c = currentCandidate()
    c.availabilityPayload = payload
    c.availabilityConfidence = 1
    c.availabilityLastConfirmedAt = nowIso()
    return c
  },
  async setChannelPref(channel: string, allowed: boolean) { await wait(); channelPrefs[channel] = allowed; return channelPrefs },
  async channelPrefs() { await wait(); return channelPrefs },
  async myMessages() { await wait(); return db.messages.filter((m) => m.recipientType === 'candidate').slice(0, 12) },
  async uploadDocument(type: string) { await wait(); uploadedDocs.add(type); return true },
  async uploadedDocs() { await wait(); return [...uploadedDocs] },
}

const appliedJobs = new Set<string>(['req-002'])
const acceptedShifts = new Set<string>(db.shiftLines.slice(0, 2).map((s) => s.id))
const checkInState: Record<string, { in?: string; out?: string; pending?: boolean }> = {}
const channelPrefs: Record<string, boolean> = { whatsapp: true, sms: true, email: true, push: true }
const uploadedDocs = new Set<string>(['Registration certificate', 'Aadhaar'])
let confirmedSlot: string | null = null
let offerAccepted = false

/* ---- client portal ---- */
const PORTAL_KEY = 'apollo.portal'
export const PORTAL_DEMO = { email: 'latha.venkatesh@apollochennai.in', password: 'portal1234', clientId: 'cli-001' }

export function portalSession() { return localStorage.getItem(PORTAL_KEY) }
export async function portalLogin(email: string, password: string) {
  await wait()
  if (email.trim().toLowerCase() !== PORTAL_DEMO.email) throw new Error('No portal account matches that email address.')
  if (password !== PORTAL_DEMO.password) throw new Error('That password is not right. Use portal1234.')
  localStorage.setItem(PORTAL_KEY, PORTAL_DEMO.clientId)
  return PORTAL_DEMO.clientId
}
export function portalLogout() { localStorage.removeItem(PORTAL_KEY) }

export const portalApi = {
  async requisitions() { await wait(); return db.requisitions.filter((r) => r.clientId === portalSession()) },
  async shortlists() {
    await wait()
    return db.shortlists.filter((s) => lookup.requisition(s.requisitionId)?.clientId === portalSession() && s.state !== 'draft')
  },
  async timesheets() { await wait(); return db.timesheets.filter((t) => t.clientId === portalSession()) },
  async invoices() { await wait(); return db.invoices.filter((i) => i.clientId === portalSession()) },
  async contract() { await wait(); return db.contracts.find((c) => c.clientId === portalSession()) ?? null },
  async rateCard() { await wait(); return db.rateCardLines.filter((r) => r.clientId === portalSession()) },
  async raiseRequisition(input: Partial<T.Requisition>) {
    const r = await actions.createRequisition({ ...input, clientId: portalSession()!, sourceChannel: 'portal' })
    return r
  },
  async approveTimesheet(id: string, decision: 'approve' | 'query', reason?: string) {
    await wait()
    const t = db.timesheets.find((x) => x.id === id)!
    t.state = decision === 'approve' ? 'approved' : 'queried'
    t.approvedAt = nowIso()
    t.approvedByRecipient = 'Latha Venkatesh'
    if (reason && t.lines[0]) t.lines[0].queryReason = reason
    return t
  },
  async respondToShortlist(id: string, responses: Record<string, { response: string; reason?: string }>) {
    await wait()
    const s = db.shortlists.find((x) => x.id === id)!
    s.state = 'responded'
    s.entries.forEach((e) => { const r = responses[e.candidateId]; if (r) { e.clientResponse = r.response as ShortlistResponse; e.clientReason = r.reason; e.respondedAt = nowIso() } })
    return s
  },
}
