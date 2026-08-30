import { Outlet, useLocation, useNavigate, NavLink } from 'react-router-dom'
import { useEffect, useState } from 'react'
import { cn } from '@/lib/utils'
import { Home, Briefcase, CalendarClock, ClipboardCheck, User, Wifi, WifiOff, Signal, BatteryFull, ArrowLeft } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { useIsMobile } from '@/hooks/use-is-mobile'

/**
 * The candidate app is React Native in production. Here it is rendered as
 * mobile-dimension routes so the screens can be reviewed and clicked through.
 * On a real phone the frame drops away and the app fills the viewport.
 */

const TABS = [
  { to: '/app/home', label: 'Home', icon: Home },
  { to: '/app/jobs', label: 'Jobs', icon: Briefcase },
  { to: '/app/shifts', label: 'Shifts', icon: CalendarClock },
  { to: '/app/applications', label: 'Applications', icon: ClipboardCheck },
  { to: '/app/profile', label: 'Profile', icon: User },
]

const NO_TABS = ['/app', '/app/login', '/app/signup', '/app/onboarding']

export function MobileFrame() {
  const isMobile = useIsMobile()
  const { pathname } = useLocation()
  const showTabs = !NO_TABS.includes(pathname)

  const app = (
    <div className={cn('bg-background flex h-full flex-col overflow-hidden', isMobile && 'min-h-dvh')}>
      <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain no-scrollbar">
        <Outlet />
      </div>
      {showTabs && <TabBar />}
    </div>
  )

  if (isMobile) return app

  return (
    <div className="from-muted/60 to-background flex min-h-screen items-center justify-center bg-gradient-to-b p-6">
      <div className="flex flex-col items-center gap-5">
        <PhoneChrome>{app}</PhoneChrome>
        <FrameCaption />
      </div>
    </div>
  )
}

function PhoneChrome({ children }: { children: React.ReactNode }) {
  return (
    <div className="relative">
      <div className="ring-foreground/10 rounded-[2.75rem] bg-neutral-900 p-3 shadow-2xl ring-1">
        <div className="relative h-[812px] w-[390px] overflow-hidden rounded-[2.1rem] bg-background">
          <StatusBar />
          <div className="h-[calc(100%-2.25rem)]">{children}</div>
          <div className="pointer-events-none absolute bottom-1.5 left-1/2 h-1 w-32 -translate-x-1/2 rounded-full bg-foreground/25" />
        </div>
      </div>
    </div>
  )
}

function StatusBar() {
  const [now, setNow] = useState(new Date())
  useEffect(() => { const t = setInterval(() => setNow(new Date()), 30000); return () => clearInterval(t) }, [])
  return (
    <div className="text-foreground flex h-9 shrink-0 items-center justify-between px-6 pt-1.5 text-xs font-medium">
      <span className="tabular-nums">{now.toTimeString().slice(0, 5)}</span>
      <div className="flex items-center gap-1.5">
        <Signal className="size-3.5" /><Wifi className="size-3.5" /><BatteryFull className="size-4" />
      </div>
    </div>
  )
}

function FrameCaption() {
  const navigate = useNavigate()
  return (
    <div className="max-w-[390px] text-center">
      <p className="text-muted-foreground text-xs leading-relaxed">
        The candidate app, at phone dimensions. Open any <code className="bg-muted rounded px-1">/app</code> route on a
        real phone and this frame drops away — the screens fill the viewport.
      </p>
      <Button variant="ghost" size="sm" className="mt-2" onClick={() => navigate('/board')}>
        <ArrowLeft className="size-3.5" /> Back to the Ops console
      </Button>
    </div>
  )
}

function TabBar() {
  return (
    <nav className="bg-background/95 grid shrink-0 grid-cols-5 border-t pb-1.5 backdrop-blur">
      {TABS.map((t) => (
        <NavLink
          key={t.to}
          to={t.to}
          className={({ isActive }) =>
            cn('flex flex-col items-center gap-0.5 py-2 text-[10px] font-medium transition-colors',
              isActive ? 'text-primary' : 'text-muted-foreground')
          }
        >
          <t.icon className="size-5" />
          {t.label}
        </NavLink>
      ))}
    </nav>
  )
}

/** Screen scaffold used by every app screen. */
export function AppScreen({
  title, back, action, children, padded = true, subtitle,
}: {
  title?: string
  subtitle?: string
  back?: string
  action?: React.ReactNode
  children: React.ReactNode
  padded?: boolean
}) {
  const navigate = useNavigate()
  return (
    <div className="flex min-h-full flex-col">
      {title && (
        <header className="bg-background/95 sticky top-0 z-10 flex items-center gap-2 border-b px-4 py-3 backdrop-blur">
          {back && (
            <button onClick={() => navigate(back)} className="-ml-1 p-1"><ArrowLeft className="size-5" /></button>
          )}
          <div className="min-w-0 flex-1">
            <h1 className="truncate text-base font-semibold">{title}</h1>
            {subtitle && <p className="text-muted-foreground truncate text-xs">{subtitle}</p>}
          </div>
          {action}
        </header>
      )}
      <div className={cn('flex-1', padded && 'px-4 py-4')}>{children}</div>
    </div>
  )
}

export function OfflineBanner({ offline, onSync }: { offline: boolean; onSync?: () => void }) {
  if (!offline) return null
  return (
    <div className="bg-[color-mix(in_oklab,var(--warning)_16%,transparent)] text-[color-mix(in_oklab,var(--warning)_75%,black)] dark:text-[var(--warning)] flex items-center gap-2 px-4 py-2 text-xs">
      <WifiOff className="size-3.5 shrink-0" />
      <span className="flex-1">Saved on this phone. It will sync with the original timestamp.</span>
      {onSync && <button onClick={onSync} className="font-semibold underline">Sync now</button>}
    </div>
  )
}
