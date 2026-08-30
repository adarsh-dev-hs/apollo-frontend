import type * as T from '@/types'

export const inr = (n: number) =>
  new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 }).format(n)

export const inrCompact = (n: number) => {
  if (n >= 10000000) return `₹${(n / 10000000).toFixed(2)} Cr`
  if (n >= 100000) return `₹${(n / 100000).toFixed(2)} L`
  if (n >= 1000) return `₹${(n / 1000).toFixed(1)}k`
  return `₹${n}`
}

export const num = (n: number) => new Intl.NumberFormat('en-IN').format(n)

export const fmtDate = (d?: string) =>
  d ? new Date(d).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' }) : '—'

export const fmtDateShort = (d?: string) =>
  d ? new Date(d).toLocaleDateString('en-IN', { day: '2-digit', month: 'short' }) : '—'

export const fmtDateTime = (d?: string) =>
  d ? new Date(d).toLocaleString('en-IN', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit', hour12: false }) : '—'

export const fmtTime = (d?: string) =>
  d ? new Date(d).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit', hour12: false }) : '—'

export function relative(d?: string) {
  if (!d) return '—'
  const diff = Date.now() - new Date(d).getTime()
  const mins = Math.round(diff / 60000)
  if (Math.abs(mins) < 1) return 'just now'
  if (Math.abs(mins) < 60) return mins > 0 ? `${mins}m ago` : `in ${-mins}m`
  const hrs = Math.round(mins / 60)
  if (Math.abs(hrs) < 24) return hrs > 0 ? `${hrs}h ago` : `in ${-hrs}h`
  const days = Math.round(hrs / 24)
  if (Math.abs(days) < 30) return days > 0 ? `${days}d ago` : `in ${-days}d`
  return fmtDate(d)
}

export const titleCase = (s: string) =>
  s.replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase())

export const sentence = (s: string) => {
  const t = s.replace(/_/g, ' ')
  return t.charAt(0).toUpperCase() + t.slice(1)
}

export const initials = (name: string) =>
  name.split(' ').slice(0, 2).map((p) => p[0]).join('').toUpperCase()

export const CATEGORY_LABEL: Record<T.CandidateCategory, string> = {
  nurse: 'Nurse',
  doctor: 'Doctor',
  allied_health: 'Allied health',
}

export const BASE_LABEL: Record<T.SupplyBase, string> = {
  base_a: 'Base A · permanent',
  base_b: 'Base B · shift',
}

export const CHANNEL_LABEL: Record<T.Channel, string> = {
  email: 'Email',
  spreadsheet: 'Spreadsheet',
  whatsapp_text: 'WhatsApp text',
  whatsapp_voice: 'WhatsApp voice',
  hrms: 'Client HRMS',
  portal: 'Client portal',
  verbal: 'Verbal capture',
}

export const ROLE_LABEL: Record<T.RoleCode, string> = {
  platform_admin: 'Platform administrator',
  fulfilment_lead: 'Fulfilment lead',
  recruiter: 'Recruiter',
  bd: 'Business development',
  verification: 'Verification & quality',
  finance: 'Finance',
  leadership: 'Leadership',
}

export const CLOSE_REASONS = [
  'Filled by client directly',
  'Requirement withdrawn',
  'Budget not approved',
  'Duplicate of another requisition',
  'Client moved to another supplier',
]

export const HOLD_REASONS = ['Client budget review', 'Awaiting site readiness', 'Seasonal pause', 'Pending contract renewal']

export const REJECTION_REASONS = [
  'Insufficient experience for the acuity level',
  'Salary expectation above the agreed band',
  'Location or travel not workable',
  'Credential pending or expired',
  'Availability could not be confirmed',
  'Client selected another candidate',
]

export const DROPOUT_REASONS = [
  'Counter-offer from current employer',
  'Accepted a role closer to home',
  'Personal or family reasons',
  'Salary not paid on time',
  'Unhappy with the unit or preceptor',
]

export const CORRECTION_REASONS = [
  'App outage — check-in could not be recorded',
  'Phone battery died mid-shift',
  'Ward confirmed attendance on the roster',
  'Candidate checked in at the wrong site',
]
