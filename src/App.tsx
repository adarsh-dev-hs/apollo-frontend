import { lazy, Suspense } from 'react'
import { BrowserRouter, Navigate, Route, Routes, useLocation } from 'react-router-dom'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { Toaster } from '@/components/ui/sonner'
import { TooltipProvider } from '@/components/ui/tooltip'
import { currentUser, getSession, hasCandidateSession } from '@/mocks/api'
import { useTheme } from '@/hooks/use-theme'

import { ConsoleShell } from '@/components/layout/ConsoleShell'
import { landingFor } from '@/components/layout/nav'
import { MobileFrame } from '@/components/layout/MobileFrame'
import { PublicShell } from '@/components/layout/PublicShell'

import Login from '@/routes/auth/Login'
import ForgotPassword from '@/routes/auth/ForgotPassword'

import Board from '@/routes/console/Board'
import Requisitions from '@/routes/console/Requisitions'
import RequisitionDetail from '@/routes/console/RequisitionDetail'
import RequisitionNew from '@/routes/console/RequisitionNew'
import Inbound, { InboundUnmatched, InboundManualEntry, Duplicates } from '@/routes/console/Inbound'
import Candidates from '@/routes/console/Candidates'
import CandidateDetail from '@/routes/console/CandidateDetail'
import Verification, { VerificationPendency } from '@/routes/console/Verification'
import Search from '@/routes/console/Search'
import Segments from '@/routes/console/Segments'
import LearnerMatches from '@/routes/console/LearnerMatches'
import { Interviews, Offers, Shortlists } from '@/routes/console/Selection'
import { Placements, PlacementDetail, Trial } from '@/routes/console/Placement'
import { Attendance, Timesheets, TimesheetDetail } from '@/routes/console/Timesheets'
import { Invoices, InvoiceDetail, BillingEvidence, Receivables } from '@/routes/console/Billing'
import { Clients, ClientDetail, Contracts, ContractDetail } from '@/routes/console/Clients'
import { LinkLog } from '@/routes/console/Links'
import {
  CadenceSettings, RepliesToReview, CallLog, CadenceRuns, DeliveryLog,
} from '@/routes/console/Engagement'
import { AssociateOnboarding, WorkforceRequests, Payroll } from '@/routes/console/Workforce'
import {
  AdminUsers, AdminRoles, AdminSettings, AdminChannels, AdminTemplates,
  AdminRankingWeights, AdminRegistries, AdminLinkTypes, AdminJobs,
  AdminOpenDecisions, AdminSystem,
} from '@/routes/console/Admin'
const R = () => import('@/routes/console/reports/Reports')
const ReportFunnel = lazy(() => R().then((m) => ({ default: m.ReportFunnel })))
const ReportFill = lazy(() => R().then((m) => ({ default: m.ReportFill })))
const ReportTrialSurvival = lazy(() => R().then((m) => ({ default: m.ReportTrialSurvival })))
const ReportStageLoss = lazy(() => R().then((m) => ({ default: m.ReportStageLoss })))
const ReportPerformance = lazy(() => R().then((m) => ({ default: m.ReportPerformance })))
const ReportRateVariance = lazy(() => R().then((m) => ({ default: m.ReportRateVariance })))
const ReportMonthlyPack = lazy(() => R().then((m) => ({ default: m.ReportMonthlyPack })))
import Showcase from '@/routes/console/Showcase'

const A = () => import('@/routes/app/Auth')
const AppLanding = lazy(() => A().then((m) => ({ default: m.AppLanding })))
const AppLogin = lazy(() => A().then((m) => ({ default: m.AppLogin })))
const AppSignup = lazy(() => A().then((m) => ({ default: m.AppSignup })))
const M = () => import('@/routes/app/Main')
const AppHome = lazy(() => M().then((m) => ({ default: m.AppHome })))
const AppJobs = lazy(() => M().then((m) => ({ default: m.AppJobs })))
const AppJobDetail = lazy(() => M().then((m) => ({ default: m.AppJobDetail })))
const AppShifts = lazy(() => M().then((m) => ({ default: m.AppShifts })))
const AppApplications = lazy(() => M().then((m) => ({ default: m.AppApplications })))
const AppCheckIn = lazy(() => M().then((m) => ({ default: m.AppCheckIn })))
const AppAvailability = lazy(() => M().then((m) => ({ default: m.AppAvailability })))
const AppDocuments = lazy(() => M().then((m) => ({ default: m.AppDocuments })))
const AppProfile = lazy(() => M().then((m) => ({ default: m.AppProfile })))
const AppNotifications = lazy(() => M().then((m) => ({ default: m.AppNotifications })))
const AppOnboarding = lazy(() => M().then((m) => ({ default: m.AppOnboarding })))
const AppPayslips = lazy(() => M().then((m) => ({ default: m.AppPayslips })))

const L = () => import('@/routes/links/LinkPages')
const LinkIndex = lazy(() => L().then((m) => ({ default: m.LinkIndex })))
const LinkPage = lazy(() => L().then((m) => ({ default: m.LinkPage })))
const P = () => import('@/routes/portal/Portal')
const PortalShell = lazy(() => P().then((m) => ({ default: m.PortalShell })))
const PortalLogin = lazy(() => P().then((m) => ({ default: m.PortalLogin })))
const PortalRequisitions = lazy(() => P().then((m) => ({ default: m.PortalRequisitions })))
const PortalRaiseRequisition = lazy(() => P().then((m) => ({ default: m.PortalRaiseRequisition })))
const PortalShortlists = lazy(() => P().then((m) => ({ default: m.PortalShortlists })))
const PortalTimesheets = lazy(() => P().then((m) => ({ default: m.PortalTimesheets })))
const PortalInvoices = lazy(() => P().then((m) => ({ default: m.PortalInvoices })))

const qc = new QueryClient({
  defaultOptions: { queries: { staleTime: 10_000, refetchOnWindowFocus: false, retry: 0 } },
})

function RequireStaff({ children }: { children: React.ReactNode }) {
  const loc = useLocation()
  if (!getSession()) return <Navigate to="/login" state={{ from: loc }} replace />
  return <>{children}</>
}

/** Where "home" is depends on the role — finance has no fulfilment board to land on. */
function ConsoleHome() {
  return <Navigate to={landingFor(currentUser().roles)} replace />
}

function RequireCandidate({ children }: { children: React.ReactNode }) {
  if (!hasCandidateSession()) return <Navigate to="/app" replace />
  return <>{children}</>
}

function Root() {
  useTheme()
  return (
    <Routes>
      <Route path="/login" element={<Login />} />
      <Route path="/forgot-password" element={<ForgotPassword />} />

      {/* ---------- Ops console ---------- */}
      <Route element={<RequireStaff><ConsoleShell /></RequireStaff>}>
        <Route path="/" element={<ConsoleHome />} />
        <Route path="/showcase" element={<Showcase />} />

        <Route path="/board" element={<Board />} />
        <Route path="/requisitions" element={<Requisitions />} />
        <Route path="/requisitions/new" element={<RequisitionNew />} />
        <Route path="/requisitions/:id" element={<RequisitionDetail />} />
        <Route path="/requisitions/:id/ranking" element={<RequisitionDetail />} />
        <Route path="/requisitions/:id/shortlist" element={<RequisitionDetail />} />
        <Route path="/inbound" element={<Inbound />} />
        <Route path="/inbound/unmatched" element={<InboundUnmatched />} />
        <Route path="/inbound/manual-entry" element={<InboundManualEntry />} />
        <Route path="/duplicates" element={<Duplicates />} />

        <Route path="/candidates" element={<Candidates />} />
        <Route path="/candidates/:id" element={<CandidateDetail />} />
        <Route path="/verification" element={<Verification />} />
        <Route path="/verification/pendency" element={<VerificationPendency />} />
        <Route path="/learner-matches" element={<LearnerMatches />} />

        <Route path="/search" element={<Search />} />
        <Route path="/segments" element={<Segments />} />

        <Route path="/interviews" element={<Interviews />} />
        <Route path="/offers" element={<Offers />} />
        <Route path="/shortlists" element={<Shortlists />} />

        <Route path="/placements" element={<Placements />} />
        <Route path="/placements/:id" element={<PlacementDetail />} />
        <Route path="/trial" element={<Trial />} />
        <Route path="/attendance" element={<Attendance />} />
        <Route path="/timesheets" element={<Timesheets />} />
        <Route path="/timesheets/:id" element={<TimesheetDetail />} />

        <Route path="/engagement/review" element={<RepliesToReview />} />
        <Route path="/engagement/calls" element={<CallLog />} />
        <Route path="/engagement/runs" element={<CadenceRuns />} />
        <Route path="/messaging/delivery-log" element={<DeliveryLog />} />

        <Route path="/invoices" element={<Invoices />} />
        <Route path="/invoices/:id" element={<InvoiceDetail />} />
        <Route path="/billing/evidence" element={<BillingEvidence />} />
        <Route path="/receivables" element={<Receivables />} />

        <Route path="/reports/funnel" element={<ReportFunnel />} />
        <Route path="/reports/fill" element={<ReportFill />} />
        <Route path="/reports/trial-survival" element={<ReportTrialSurvival />} />
        <Route path="/reports/stage-loss" element={<ReportStageLoss />} />
        <Route path="/reports/performance" element={<ReportPerformance />} />
        <Route path="/reports/rate-variance" element={<ReportRateVariance />} />
        <Route path="/reports/monthly-pack" element={<ReportMonthlyPack />} />

        <Route path="/clients" element={<Clients />} />
        <Route path="/clients/:id" element={<ClientDetail />} />
        <Route path="/contracts" element={<Contracts />} />
        <Route path="/contracts/:id" element={<ContractDetail />} />
        <Route path="/links" element={<LinkLog />} />

        <Route path="/workforce/onboarding" element={<AssociateOnboarding />} />
        <Route path="/workforce/requests" element={<WorkforceRequests />} />
        <Route path="/workforce/payroll" element={<Payroll />} />

        <Route path="/admin/users" element={<AdminUsers />} />
        <Route path="/admin/roles" element={<AdminRoles />} />
        <Route path="/admin/settings" element={<AdminSettings />} />
        <Route path="/admin/channels" element={<AdminChannels />} />
        <Route path="/admin/templates" element={<AdminTemplates />} />
        <Route path="/admin/cadence" element={<CadenceSettings />} />
        <Route path="/admin/ranking-weights" element={<AdminRankingWeights />} />
        <Route path="/admin/registries" element={<AdminRegistries />} />
        <Route path="/admin/link-types" element={<AdminLinkTypes />} />
        <Route path="/admin/jobs" element={<AdminJobs />} />
        <Route path="/admin/open-decisions" element={<AdminOpenDecisions />} />
        <Route path="/admin/system" element={<AdminSystem />} />

        <Route path="*" element={<ConsoleHome />} />
      </Route>

      {/* ---------- Candidate app · mobile dimensions ---------- */}
      <Route path="/app" element={<MobileFrame />}>
        <Route index element={<AppLanding />} />
        <Route path="login" element={<AppLogin />} />
        <Route path="signup" element={<AppSignup />} />
        <Route path="home" element={<RequireCandidate><AppHome /></RequireCandidate>} />
        <Route path="jobs" element={<RequireCandidate><AppJobs /></RequireCandidate>} />
        <Route path="jobs/:id" element={<RequireCandidate><AppJobDetail /></RequireCandidate>} />
        <Route path="shifts" element={<RequireCandidate><AppShifts /></RequireCandidate>} />
        <Route path="applications" element={<RequireCandidate><AppApplications /></RequireCandidate>} />
        <Route path="check-in" element={<RequireCandidate><AppCheckIn /></RequireCandidate>} />
        <Route path="availability" element={<RequireCandidate><AppAvailability /></RequireCandidate>} />
        <Route path="documents" element={<RequireCandidate><AppDocuments /></RequireCandidate>} />
        <Route path="profile" element={<RequireCandidate><AppProfile /></RequireCandidate>} />
        <Route path="notifications" element={<RequireCandidate><AppNotifications /></RequireCandidate>} />
        <Route path="onboarding" element={<RequireCandidate><AppOnboarding /></RequireCandidate>} />
        <Route path="payslips" element={<RequireCandidate><AppPayslips /></RequireCandidate>} />
      </Route>

      {/* ---------- Client link pages · public, no account ---------- */}
      <Route path="/l" element={<PublicShell />}>
        <Route index element={<LinkIndex />} />
        <Route path=":token" element={<LinkPage />} />
      </Route>

      {/* ---------- Client portal ---------- */}
      <Route path="/portal" element={<PortalLogin />} />
      <Route path="/portal" element={<PortalShell />}>
        <Route path="requisitions" element={<PortalRequisitions />} />
        <Route path="requisitions/new" element={<PortalRaiseRequisition />} />
        <Route path="shortlists" element={<PortalShortlists />} />
        <Route path="timesheets" element={<PortalTimesheets />} />
        <Route path="invoices" element={<PortalInvoices />} />
      </Route>
    </Routes>
  )
}

export default function App() {
  return (
    <QueryClientProvider client={qc}>
      <TooltipProvider delayDuration={200}>
        <BrowserRouter>
          <Suspense fallback={<div className="text-muted-foreground flex min-h-dvh items-center justify-center text-sm">Loading…</div>}>
            <Root />
          </Suspense>
        </BrowserRouter>
        <Toaster richColors closeButton position="bottom-right" />
      </TooltipProvider>
    </QueryClientProvider>
  )
}
