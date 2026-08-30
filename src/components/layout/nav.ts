import type { RoleCode } from '@/types'
import {
  LayoutDashboard, Inbox, Users, Search, CalendarCheck, Briefcase, ClipboardCheck,
  Receipt, ChartColumn, Building2, Settings, Link2, MessageSquare, Radio, Wallet,
  ShieldCheck, FileSpreadsheet, GitBranch, Boxes, ScrollText, HeartPulse, Truck,
  GraduationCap, ListChecks, CalendarDays, Clock, Phone, Repeat, Send, TrendingUp,
  ChartLine, TrendingDown, ChartPie, Percent, FileText, UserPlus, CircleCheck,
  Banknote, UserCog, KeyRound, Mail, CalendarClock, SlidersHorizontal, Database,
  Tag, CircleQuestionMark, Activity, Copy, PenLine, MailQuestionMark,
} from 'lucide-react'

export interface NavItem {
  label: string
  to: string
  icon: typeof Inbox
  badgeKey?: string
  /** Renders indented beneath the item above it — a detail view of the same thing. */
  child?: boolean
  /** Extra words that should find this screen in the command palette. */
  keywords?: string
}

export interface NavGroup {
  label: string
  icon: typeof Inbox
  /** One line explaining what this part of the platform is for. */
  hint: string
  permission: RoleCode[]
  items: NavItem[]
}

const ALL: RoleCode[] = ['platform_admin', 'fulfilment_lead', 'recruiter', 'bd', 'verification', 'finance', 'leadership']
const OPS: RoleCode[] = ['platform_admin', 'fulfilment_lead', 'recruiter', 'leadership']

export const NAV: NavGroup[] = [
  {
    label: 'Demand', icon: LayoutDashboard, permission: [...OPS, 'bd'],
    hint: 'What clients are asking for, and how it arrives',
    items: [
      { label: 'Fulfilment board', to: '/board', icon: LayoutDashboard, badgeKey: 'openRequisitions', keywords: 'home dashboard demand overview' },
      { label: 'Requisitions', to: '/requisitions', icon: ScrollText, keywords: 'roles vacancies openings' },
      { label: 'Inbound', to: '/inbound', icon: Inbox, badgeKey: 'inboundToTriage', keywords: 'email whatsapp triage payload' },
      { label: 'Unmatched senders', to: '/inbound/unmatched', icon: MailQuestionMark, child: true },
      { label: 'Manual entry', to: '/inbound/manual-entry', icon: PenLine, child: true },
      { label: 'Suspected duplicates', to: '/duplicates', icon: Copy, child: true },
    ],
  },
  {
    label: 'Candidates', icon: Users, permission: [...ALL],
    hint: 'One record per person, and the proof behind it',
    items: [
      { label: 'Candidate list', to: '/candidates', icon: Users, keywords: 'people nurses doctors supply' },
      { label: 'Verification queue', to: '/verification', icon: ShieldCheck, badgeKey: 'verificationPending', keywords: 'credentials registry checks' },
      { label: 'Pendency', to: '/verification/pendency', icon: Clock, child: true, keywords: 'waiting stuck ageing' },
      { label: 'Learner matches', to: '/learner-matches', icon: GraduationCap, keywords: 'students training pipeline' },
    ],
  },
  {
    label: 'Matching', icon: Search, permission: OPS,
    hint: 'Find the right people for open demand',
    items: [
      { label: 'Candidate search', to: '/search', icon: Search, keywords: 'find filter skills' },
      { label: 'Talent segments', to: '/segments', icon: Boxes, keywords: 'saved lists cohorts pools' },
    ],
  },
  {
    label: 'Selection', icon: CalendarCheck, permission: OPS,
    hint: 'From shortlist to a signed offer',
    items: [
      { label: 'Shortlists', to: '/shortlists', icon: ListChecks, keywords: 'sent to client' },
      { label: 'Interviews', to: '/interviews', icon: CalendarCheck, keywords: 'schedule slots feedback' },
      { label: 'Offers', to: '/offers', icon: Briefcase, keywords: 'accepted declined signed' },
    ],
  },
  {
    label: 'Placement', icon: HeartPulse, permission: [...OPS, 'finance'],
    hint: 'People who joined, and whether they stayed',
    items: [
      { label: 'Placements', to: '/placements', icon: HeartPulse, keywords: 'joined started' },
      { label: 'Trial dashboard', to: '/trial', icon: ClipboardCheck, badgeKey: 'day90Upcoming', keywords: 'day 90 retention survival' },
      { label: 'Attendance', to: '/attendance', icon: CalendarDays, keywords: 'check in shifts exceptions no show' },
      { label: 'Timesheets', to: '/timesheets', icon: Clock, badgeKey: 'timesheetsAwaiting', keywords: 'hours approval period' },
    ],
  },
  {
    label: 'Engagement', icon: Radio, permission: [...OPS],
    hint: 'Every message the platform sent, and what came back',
    items: [
      { label: 'Replies to review', to: '/engagement/review', icon: MessageSquare, keywords: 'inbox responses whatsapp' },
      { label: 'Call log', to: '/engagement/calls', icon: Phone, keywords: 'phone outcomes' },
      { label: 'Cadence runs', to: '/engagement/runs', icon: Repeat, keywords: 'sequences automation' },
      { label: 'Delivery log', to: '/messaging/delivery-log', icon: Send, keywords: 'sent delivered failed sms' },
    ],
  },
  {
    label: 'Billing', icon: Receipt, permission: ['finance', 'platform_admin', 'leadership'],
    hint: 'What can be invoiced, and what proves it',
    items: [
      { label: 'Invoices', to: '/invoices', icon: Receipt, keywords: 'bills raised' },
      { label: 'Billing evidence', to: '/billing/evidence', icon: ShieldCheck, keywords: 'triggers proof day 90' },
      { label: 'Money owed', to: '/receivables', icon: Wallet, keywords: 'receivables outstanding ageing' },
    ],
  },
  {
    label: 'Reporting', icon: ChartColumn, permission: ALL,
    hint: 'How the operation is actually performing',
    items: [
      { label: 'Funnel', to: '/reports/funnel', icon: ChartColumn, keywords: 'conversion stages' },
      { label: 'Fill and time to fill', to: '/reports/fill', icon: TrendingUp, keywords: 'speed sla' },
      { label: 'Trial survival', to: '/reports/trial-survival', icon: ChartLine, keywords: 'retention day 90' },
      { label: 'Where candidates drop out', to: '/reports/stage-loss', icon: TrendingDown, keywords: 'leakage stage loss' },
      { label: 'Channel & recruiter', to: '/reports/performance', icon: ChartPie, keywords: 'source performance' },
      { label: 'Rate variance', to: '/reports/rate-variance', icon: Percent, keywords: 'margin pricing' },
      { label: 'Monthly pack', to: '/reports/monthly-pack', icon: FileText, keywords: 'board report export' },
    ],
  },
  {
    label: 'Clients', icon: Building2, permission: ['bd', 'platform_admin', 'finance', 'fulfilment_lead', 'leadership'],
    hint: 'Hospitals, their terms, and how we reach them',
    items: [
      { label: 'Clients', to: '/clients', icon: Building2, keywords: 'hospitals accounts sites' },
      { label: 'Contracts', to: '/contracts', icon: FileSpreadsheet, keywords: 'terms rate card' },
      { label: 'Client links', to: '/links', icon: Link2, keywords: 'tokenised one time link' },
    ],
  },
  {
    label: 'Workforce', icon: Truck, permission: ['platform_admin', 'finance', 'fulfilment_lead'],
    hint: 'Associates on our own books',
    items: [
      { label: 'Associate onboarding', to: '/workforce/onboarding', icon: UserPlus, keywords: 'joining documents' },
      { label: 'Requests & approvals', to: '/workforce/requests', icon: CircleCheck, keywords: 'leave advance' },
      { label: 'Payroll', to: '/workforce/payroll', icon: Banknote, keywords: 'salary payslip' },
    ],
  },
  {
    label: 'Admin', icon: Settings, permission: ['platform_admin'],
    hint: 'Configuration — changed here, obeyed everywhere',
    items: [
      { label: 'Users', to: '/admin/users', icon: UserCog, keywords: 'staff accounts' },
      { label: 'Roles', to: '/admin/roles', icon: KeyRound, keywords: 'permissions access' },
      { label: 'Settings & lists', to: '/admin/settings', icon: Settings, keywords: 'lookups options' },
      { label: 'Channels', to: '/admin/channels', icon: Radio, keywords: 'whatsapp email adapters' },
      { label: 'Message templates', to: '/admin/templates', icon: Mail, keywords: 'copy content' },
      { label: 'Contact schedules', to: '/admin/cadence', icon: CalendarClock, keywords: 'cadence timing' },
      { label: 'Ranking weights', to: '/admin/ranking-weights', icon: SlidersHorizontal, keywords: 'scoring match' },
      { label: 'Registries', to: '/admin/registries', icon: Database, keywords: 'council verification source' },
      { label: 'Link types', to: '/admin/link-types', icon: Tag, keywords: 'tokenised link config' },
      { label: 'Jobs & schedules', to: '/admin/jobs', icon: GitBranch, keywords: 'background queue cron' },
      { label: 'Open decisions', to: '/admin/open-decisions', icon: CircleQuestionMark, keywords: 'unresolved questions' },
      { label: 'System health', to: '/admin/system', icon: Activity, keywords: 'status uptime errors' },
    ],
  },
]

export function navFor(roles: RoleCode[]): NavGroup[] {
  return NAV.filter((g) => g.permission.some((p) => roles.includes(p)))
}

/** Longest-prefix match, so /requisitions/req-004 still resolves to Requisitions. */
export function locate(pathname: string): { group: NavGroup; item: NavItem } | undefined {
  let best: { group: NavGroup; item: NavItem } | undefined
  for (const group of NAV) {
    for (const item of group.items) {
      const hit = pathname === item.to || pathname.startsWith(item.to + '/')
      if (hit && (!best || item.to.length > best.item.to.length)) best = { group, item }
    }
  }
  return best
}

/** Flat, role-filtered list for the command palette. */
export function navSearchItems(roles: RoleCode[]) {
  return navFor(roles).flatMap((g) => g.items.map((i) => ({ ...i, group: g.label })))
}

/** The first screen a role can actually reach. Roles differ enough that a fixed landing route strands some of them. */
export function landingFor(roles: RoleCode[]): string {
  return navFor(roles)[0]?.items[0]?.to ?? '/board'
}
