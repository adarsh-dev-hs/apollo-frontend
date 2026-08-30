/* Domain types — mirrors docs/00-foundation/00-03-domain-model.md */

export type CandidateCategory = 'nurse' | 'doctor' | 'allied_health'
export type CareSetting = 'hospital' | 'home_healthcare'
export type ServiceLine = 'permanent' | 'contractual'
export type SupplyBase = 'base_a' | 'base_b'
export type TrafficLight = 'green' | 'amber' | 'red'
export type Channel =
  | 'email' | 'spreadsheet' | 'whatsapp_text' | 'whatsapp_voice' | 'hrms' | 'portal' | 'verbal'

export type RoleCode =
  | 'platform_admin' | 'fulfilment_lead' | 'recruiter' | 'bd'
  | 'verification' | 'finance' | 'leadership'

export interface User {
  id: string
  fullName: string
  email: string
  roles: RoleCode[]
  siteIds: string[]
  status: 'invited' | 'active' | 'deactivated'
  lastLoginAt?: string
  isSiteResident: boolean
}

export interface Client {
  id: string
  legalName: string
  tradingName: string
  gstNumber: string
  billingAddress: string
  careSetting: CareSetting
  serviceLines: ServiceLine[]
  status: 'draft' | 'active' | 'suspended' | 'closed'
  ownerUserId: string
  createdAt: string
}

export interface Location {
  id: string
  clientId: string
  name: string
  city: string
  state: string
  careSetting: CareSetting
  isActive: boolean
}

export interface Department {
  id: string
  locationId: string
  name: string
  isActive: boolean
}

export interface ClientContact {
  id: string
  clientId: string
  locationId?: string
  fullName: string
  roleTitle: string
  email: string
  whatsapp: string
  linkTypes: LinkTypeCode[]
  isActive: boolean
}

export interface SenderIdentity {
  id: string
  clientId: string
  locationId?: string
  identityType: 'email' | 'whatsapp' | 'hrms_tenant'
  identityValue: string
  isActive: boolean
}

export interface RateCardLine {
  id: string
  clientId: string
  roleCode: string
  skillCode?: string
  locationId?: string
  category: CandidateCategory
  agreedRate: number
  baselineRate: number
  rateUnit: 'per_shift' | 'per_hour' | 'per_placement_pct'
  effectiveFrom: string
}

export interface Contract {
  id: string
  reference: string
  clientId: string
  status: 'draft' | 'active' | 'renewed' | 'expired' | 'terminated'
  currentVersion: number
  serviceLines: ServiceLine[]
  startsOn: string
  endsOn: string
  value: number
  permanentFeePct: number
  guaranteePeriodDays: number
  paymentTermsDays: number
  signedDocument?: string
  versions: ContractVersion[]
}

export interface ContractVersion {
  version: number
  effectiveFrom: string
  permanentFeePct: number
  guaranteePeriodDays: number
  paymentTermsDays: number
  value: number
  changedBy: string
  changedAt: string
  changedTerms: string[]
}

export interface ClientWindowConfig {
  clientId: string
  retentionConfirmationDays: number | null
  timesheetApprovalDays: number | null
  requisitionFollowupDays: number | null
}

export type InboundState =
  | 'received' | 'identified' | 'unmatched' | 'parsed' | 'unparseable' | 'consumed' | 'discarded'

export interface InboundRecord {
  id: string
  channel: Channel
  senderRaw: string
  senderName: string
  clientId?: string
  receivedAt: string
  state: InboundState
  intentSet?: 'demand' | 'candidate_response' | 'learner_record'
  intentConfidence?: number
  rawPayload: string
  transcript?: string
  hasAudio?: boolean
  consumedBy?: string
  requisitionId?: string
}

export type RequisitionStatus =
  | 'incomplete' | 'awaiting_client' | 'complete' | 'open' | 'in_fulfilment'
  | 'on_hold' | 'partially_filled' | 'filled' | 'closed' | 'awaiting_approval'

export interface Requisition {
  id: string
  reference: string
  clientId: string
  locationId: string
  departmentId?: string
  serviceLine: ServiceLine
  category: CandidateCategory
  careSetting: CareSetting
  roleTitle: string
  status: RequisitionStatus
  positionsRequested: number
  positionsFilled: number
  missingFields: string[]
  completeness: number
  firstCompleteAt?: string
  daysAged: number
  heldDays: number
  ownerId?: string
  allocatedRecruiterIds: string[]
  sourceChannel: Channel
  inboundRecordId?: string
  rateMatched: boolean
  rateReference: string
  attributes: Record<string, string>
  targetJoinDate?: string
  startDate?: string
  createdAt: string
  createdBy: string
  closeReason?: string
  holdReason?: string
  versions: RequisitionVersion[]
  transitions: StatusTransition[]
  allocations: AllocationRecord[]
  priorityScore?: number
  priorityFactors?: Record<string, number>
}

export interface RequisitionVersion {
  version: number
  changedFields: string[]
  changeSource: 'manual' | 'inbound_revision' | 'system'
  createdAt: string
  createdBy: string
}

export interface StatusTransition {
  id: string
  from: string | null
  to: string
  reason?: string
  actor: string
  occurredAt: string
}

export interface AllocationRecord {
  id: string
  recruiterId: string
  allocatedAt: string
  allocatedBy: string
  removedAt?: string
}

export interface ShiftDemandLine {
  id: string
  requisitionId: string
  shiftDate: string
  startsAt: string
  endsAt: string
  positionsRequested: number
  positionsFilled: number
  visitAddress?: string
  state: 'open' | 'partially_filled' | 'filled' | 'held' | 'cancelled'
}

export interface Candidate {
  id: string
  reference: string
  fullName: string
  category: CandidateCategory
  phone: string
  email: string
  city: string
  state: string
  experienceYears: number
  bases: SupplyBase[]
  profileState:
    | 'registered' | 'profile_complete' | 'verification_pending'
    | 'verified' | 'partly_verified' | 'failed'
  availabilityConfidence: number
  availabilityLastConfirmedAt?: string
  availabilityPayload: string
  clinicalRating: number | null
  isRetainedPool: boolean
  source: 'app' | 'migration' | 'ops' | 'learner_record'
  consentBasis: 'app' | 'migrated_unverified' | 'ops'
  attributes: Record<string, string>
  credentials: Credential[]
  documents: CandidateDocument[]
  certifications: Certification[]
  createdAt: string
  avatarTone: number
}

export interface Credential {
  id: string
  candidateId: string
  credentialType: string
  issuer: string
  registrationNumber: string
  validFrom: string
  validTo: string
  verificationMethod: 'api' | 'manual' | 'document_only'
  state: 'claimed' | 'submitted' | 'checking' | 'verified' | 'flagged' | 'rejected' | 'expired'
  outcome?: TrafficLight
}

export interface CandidateDocument {
  id: string
  candidateId: string
  documentType: string
  fileName: string
  reviewState: 'pending' | 'accepted' | 'rejected'
  rejectionReason?: string
  extracted?: Record<string, { value: string; confidence: number }>
  uploadedAt: string
}

export interface Certification {
  id: string
  candidateId: string
  name: string
  provider: string
  completedOn: string
  source: 'manual' | 'external'
}

export interface VerificationCase {
  id: string
  candidateId: string
  checkType: string
  credentialId?: string
  state:
    | 'queued' | 'in_progress' | 'awaiting_registry'
    | 'awaiting_candidate' | 'manual_review' | 'resolved'
  outcome?: TrafficLight
  pendencyCause?: 'candidate' | 'registry' | 'reviewer'
  pendencySince?: string
  registryAnswer?: string
  overridden: boolean
  overrideReason?: string
  openedAt: string
  resolvedAt?: string
}

export interface RankEntry {
  candidateId: string
  rank: number
  score: number
  met: string[]
  partiallyMet: string[]
  unmet: string[]
  availabilityStale: boolean
  overridden?: { fromRank: number; toRank: number; reason: string; by: string }
}

export interface RankedSet {
  id: string
  requisitionId: string
  weightSetId: string
  state: 'generating' | 'current' | 'stale' | 'failed'
  staleReason?: string
  failureReason?: string
  generatedAt: string
  entries: RankEntry[]
}

export interface WeightSet {
  id: string
  category: CandidateCategory
  base: SupplyBase
  version: number
  effectiveFrom: string
  weights: Record<string, number>
  eligibility: Record<string, 'exclude' | 'reduce'>
}

export interface Shortlist {
  id: string
  requisitionId: string
  state: 'draft' | 'submitted' | 'awaiting_client' | 'responded' | 'superseded'
  submittedAt?: string
  submittedBy?: string
  clientLinkId?: string
  entries: ShortlistEntry[]
}

export interface ShortlistEntry {
  candidateId: string
  position: number
  addedFrom: 'ranked_set' | 'search'
  clientResponse?: 'accepted' | 'rejected' | 'interview_requested'
  clientReason?: string
  respondedAt?: string
}

export interface Interview {
  id: string
  requisitionId: string
  candidateId: string
  state:
    | 'proposed' | 'confirmed' | 'held' | 'feedback_recorded'
    | 'rescheduled' | 'cancelled' | 'expired'
  format: 'in_person' | 'video' | 'phone'
  scheduledStart?: string
  candidateConfirmedAt?: string
  clientConfirmedAt?: string
  rescheduleCount: number
  cancellationReason?: string
  feedback?: InterviewFeedback
  recruiterId: string
}

export interface InterviewFeedback {
  ratings: Record<string, number>
  comments: string
  submittedAt: string
  source: 'apollo' | 'client_link'
}

export interface SelectionDecision {
  id: string
  requisitionId: string
  candidateId: string
  decision: 'accepted' | 'held' | 'rejected'
  reasonCode?: string
  reasonText?: string
  decidedBy: string
  decidedAt: string
}

export interface Offer {
  id: string
  reference: string
  requisitionId: string
  candidateId: string
  state: 'draft' | 'generated' | 'sent' | 'opened' | 'signed' | 'expired' | 'declined' | 'withdrawn'
  ctc: number
  placementFeePct: number
  contractVersion: number
  expiresAt: string
  sentAt?: string
  openedAt?: string
  signedAt?: string
  declinedReason?: string
  templateName: string
}

export type LinkTypeCode =
  | 'shortlist_response' | 'day_30_check_in' | 'day_60_check_in'
  | 'day_90_retention' | 'timesheet_approval'

export interface LinkType {
  code: LinkTypeCode
  name: string
  validityHours: number
  isBillingTrigger: boolean
  canBeBillingTrigger: boolean
  supportsDeemed: boolean
  consumer: string
}

export interface ClientLink {
  id: string
  token: string
  linkTypeCode: LinkTypeCode
  clientId: string
  recipientId: string
  subjectType: 'shortlist' | 'placement' | 'timesheet'
  subjectId: string
  state: 'issued' | 'sent' | 'opened' | 'answered' | 'expired' | 'deemed' | 'revoked'
  issuedAt: string
  sentAt?: string
  firstOpenedAt?: string
  answeredAt?: string
  expiresAt: string
  deemedAt?: string
  deemedWindowDays?: number
  deemedWindowSource?: 'client' | 'platform_default'
}

export interface Placement {
  id: string
  reference: string
  candidateId: string
  requisitionId: string
  offerId?: string
  clientId: string
  locationId: string
  serviceLine: ServiceLine
  joiningDate?: string
  state: 'offered' | 'joined' | 'in_trial' | 'trial_survived' | 'trial_ended' | 'dropped_out'
  trialDay: number
  contractVersion: number
  ctc: number
  privileging?: {
    state: 'requested' | 'granted' | 'rejected' | 'not_required'
    grantedFrom?: string
    reason?: string
  }
  dropOut?: { kind: 'did_not_join' | 'left_early'; reason: string; occurredOn: string }
  trialEvents: TrialEvent[]
  retentionRecord?: RetentionRecord
  hasLinkRecipient: boolean
}

export interface TrialEvent {
  id: string
  dayOffset: number
  audience: 'candidate' | 'client'
  dueOn: string
  state: 'scheduled' | 'due' | 'answered' | 'escalated' | 'missed'
  answers?: Record<string, string>
  flagged?: boolean
}

export interface RetentionRecord {
  id: string
  outcome: 'retained' | 'not_retained'
  basis: 'acknowledged' | 'deemed'
  recipientName?: string
  acknowledgedAt?: string
  deemedAt?: string
  deemedWindowDays?: number
  deemedWindowSource?: 'client' | 'platform_default'
  contractVersion: number
}

export interface ShiftAttendance {
  id: string
  shiftLineId: string
  requisitionId: string
  candidateId: string
  clientId: string
  locationId: string
  shiftDate: string
  expectedStart: string
  expectedEnd: string
  checkedInAt?: string
  checkedOutAt?: string
  locationFlag: 'within_expected' | 'outside_expected' | 'unknown'
  wasOfflineSync: boolean
  state: 'expected' | 'checked_in' | 'checked_out' | 'no_show' | 'exception' | 'resolved'
  exceptionKind?: string
  correctionReason?: string
  hours: number
}

export interface Timesheet {
  id: string
  reference: string
  clientId: string
  locationId: string
  periodStart: string
  periodEnd: string
  state:
    | 'building' | 'built' | 'internally_approved' | 'sent_for_approval'
    | 'approved' | 'deemed_approved' | 'queried' | 'invoiced' | 'void'
  hasUnresolvedExceptions: boolean
  totalHours: number
  totalValue: number
  sentForApprovalAt?: string
  approvalWindowDays?: number
  approvalWindowSource?: 'client' | 'platform_default'
  approvedAt?: string
  approvedByRecipient?: string
  deemedAt?: string
  clientLinkId?: string
  lines: TimesheetLine[]
}

export interface TimesheetLine {
  id: string
  candidateId: string
  shiftDate: string
  hours: number
  rate: number
  value: number
  hasException: boolean
  queryReason?: string
}

export interface BillingTrigger {
  id: string
  triggerType: 'retention_day_90' | 'approved_timesheet'
  placementId?: string
  timesheetId?: string
  clientId: string
  contractVersion: number
  basis: 'acknowledged' | 'deemed'
  recipientName?: string
  state: 'pending' | 'confirmed' | 'consumed' | 'void'
  occurredAt: string
  termsSnapshot: Record<string, string | number>
}

export interface Invoice {
  id: string
  reference: string
  invoiceType: 'permanent_placement' | 'shift'
  billingTriggerId: string
  clientId: string
  contractVersion: number
  periodStart?: string
  periodEnd?: string
  subtotal: number
  tax: number
  total: number
  state: 'draft' | 'raised' | 'exported' | 'cancelled'
  raisedAt?: string
  lines: InvoiceLine[]
}

export interface InvoiceLine {
  id: string
  description: string
  candidateId?: string
  quantity: number
  unitRate: number
  amount: number
  basis: string
}

export interface Receivable {
  id: string
  invoiceId: string
  clientId: string
  amountDue: number
  amountSettled: number
  dueDate: string
  state: 'open' | 'part_settled' | 'settled' | 'written_off'
  daysOverdue: number
}

export interface Segment {
  id: string
  code: string
  name: string
  category: CandidateCategory
  base: SupplyBase
  candidateCount: number
  isEnabled: boolean
  cadence: {
    intervalDays: number
    channelOrder: string[]
    questionSet: string
    stalenessThreshold: number
    decayHalfLifeDays: number
  }
  projectedMonthlyMessages: number
  projectedMonthlyCost: number
}

export interface CadenceRun {
  id: string
  segmentId: string
  runDate: string
  selectedCount: number
  suppressedOptOut: number
  suppressedFrequency: number
  suppressedConsent: number
  projectedCostUnits: number
}

export interface AvailabilityResponse {
  id: string
  candidateId: string
  channel: 'app' | 'whatsapp' | 'voice'
  payload: string
  rawText?: string
  interpreted?: string
  isStructured: boolean
  confidence?: number
  state: 'received' | 'understood' | 'needs_review' | 'confirmed' | 'rejected'
  receivedAt: string
}

export interface VoiceCall {
  id: string
  candidateId: string
  campaignId: string
  state: 'queued' | 'dialling' | 'connected' | 'completed' | 'no_answer' | 'failed'
  durationSeconds: number
  transcript?: string
  extractionConfidence?: number
  costUnits: number
  startedAt: string
}

export interface Message {
  id: string
  templateCode: string
  channel: 'whatsapp' | 'sms' | 'email' | 'push'
  cause: string
  recipientType: 'candidate' | 'client_contact' | 'user'
  recipientName: string
  recipientAddress: string
  status: 'queued' | 'sent' | 'delivered' | 'read' | 'failed' | 'given_up' | 'suppressed'
  queuedAt: string
  deliveredAt?: string
  costUnits: number
  error?: string
  body: string
}

export interface Template {
  id: string
  code: string
  name: string
  channel: 'whatsapp' | 'sms' | 'email' | 'push'
  purpose: 'operational' | 'statutory' | 'contractual' | 'cadence'
  body: string
  variables: string[]
  approvalState: 'not_required' | 'draft' | 'submitted' | 'approved' | 'rejected'
  approvalSubmittedAt?: string
  isActive: boolean
}

export interface AuditEntry {
  id: string
  entityType: string
  entityId: string
  action: string
  actorLabel: string
  actorType: 'staff' | 'candidate' | 'client_user' | 'link' | 'system'
  occurredAt: string
  summary: string
  reason?: string
}

export interface JobRun {
  id: string
  queue: string
  jobClass: 'interactive' | 'provider' | 'batch' | 'schedule'
  status: 'enqueued' | 'running' | 'completed' | 'failed' | 'dead_letter' | 'cancelled'
  attempt: number
  maxAttempts: number
  rowsAffected?: number
  enqueuedAt: string
  finishedAt?: string
  error?: string
}

export interface Registry {
  code: string
  name: string
  market: string
  interfaceType: 'identity' | 'certification' | 'qualification'
  mode: 'api' | 'manual' | 'disabled'
  categories: CandidateCategory[]
  costPerCheck: number
  slaHours: number
  errorRate: number
  lastSuccessAt: string
}

export interface OpenDecision {
  ref: string
  question: string
  owner: string
  blocks: string
  assumption: string
  isEstimateBlocker: boolean
  source: 'Part A' | 'Part B M3' | 'Hiresense'
}

export interface AssociateProfile {
  id: string
  candidateId: string
  placementId: string
  state: 'not_started' | 'in_progress' | 'complete' | 'verified'
  missingMandatory: string[]
  bankMasked: string
  uan: string
  forms: StatutoryForm[]
  checklist: ChecklistItem[]
}

export interface StatutoryForm {
  code: string
  name: string
  state: 'pending' | 'submitted' | 'returned' | 'verified'
  returnedReason?: string
}

export interface ChecklistItem {
  documentType: string
  state: 'awaiting' | 'received' | 'accepted' | 'rejected'
  blocksPayroll: boolean
}

export interface WorkforceRequest {
  id: string
  requestType: 'salary_revision' | 'advance' | 'hold' | 'release'
  subjectName: string
  beforeValue: string
  afterValue: string
  valueAmount: number
  state: 'drafted' | 'submitted' | 'approved' | 'rejected' | 'applied'
  raisedBy: string
  raisedAt: string
  approvedBy?: string
  rejectedReason?: string
}

export interface PayrollCycle {
  id: string
  periodStart: string
  periodEnd: string
  state:
    | 'open' | 'inputs_locked' | 'sent' | 'results_received'
    | 'payslips_issued' | 'closed' | 'failed'
  associateCount: number
  blockedCount: number
  grossTotal: number
  netTotal: number
}

/* ---- candidate app ---- */

export interface AppJob {
  id: string
  requisitionId: string
  roleTitle: string
  clientName: string
  location: string
  category: CandidateCategory
  ctcRange: string
  postedAt: string
  applied: boolean
  description: string
  requirements: string[]
}

export interface AppShift {
  id: string
  shiftLineId: string
  clientName: string
  location: string
  date: string
  startsAt: string
  endsAt: string
  rate: number
  distanceKm: number
  accepted: boolean
  full: boolean
  visitAddress?: string
}

export interface AppApplication {
  id: string
  jobTitle: string
  clientName: string
  stage: 'applied' | 'shortlisted' | 'interviewing' | 'offered' | 'joined' | 'rejected'
  updatedAt: string
  interview?: { proposedSlots: string[]; confirmedSlot?: string }
  offer?: { id: string; ctc: number; expiresAt: string; accepted: boolean }
}

export interface AppCheckIn {
  id: string
  shiftId: string
  clientName: string
  location: string
  date: string
  startsAt: string
  endsAt: string
  checkedInAt?: string
  checkedOutAt?: string
  pendingSync: boolean
}
