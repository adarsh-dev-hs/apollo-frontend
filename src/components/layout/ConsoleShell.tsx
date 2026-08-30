import { useMemo, useState } from 'react'
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { api, currentUser, login, logout, DEMO_LOGINS } from '@/mocks/api'
import { landingFor, locate, navFor, navSearchItems, type NavGroup } from './nav'
import { cn } from '@/lib/utils'
import { initials, ROLE_LABEL } from '@/lib/format'
import { Button } from '@/components/ui/button'
import { Avatar, AvatarFallback } from '@/components/ui/avatar'
import { Badge } from '@/components/ui/badge'
import { Sheet, SheetContent, SheetTrigger, SheetTitle } from '@/components/ui/sheet'
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '@/components/ui/collapsible'
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip'
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel,
  DropdownMenuSeparator, DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { CommandDialog, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList, CommandSeparator } from '@/components/ui/command'
import {
  Menu, Search, LogOut, Smartphone, Moon, Sun, ExternalLink, Sparkles,
  ChevronDown, UserCog, CornerDownLeft, ArrowUp, ArrowDown,
} from 'lucide-react'
import { useTheme } from '@/hooks/use-theme'
import { useCommandK } from '@/hooks/use-command-k'
import { toast } from 'sonner'

/**
 * One group open at a time, and it follows wherever you are. With eleven groups
 * that keeps the whole map on screen without scrolling, and makes "where am I"
 * answerable at a glance.
 */
function useOpenGroup(activeGroup?: string) {
  const [override, setOverride] = useState<string | null>(null) // null = follow the active group
  const [seen, setSeen] = useState(activeGroup)

  // Navigating wins over a manual toggle: land in a section and that section opens.
  if (activeGroup !== seen) {
    setSeen(activeGroup)
    setOverride(null)
  }

  return {
    open: override ?? activeGroup,
    set: (label: string, next: boolean) => setOverride(next ? label : ''),
  }
}

function SidebarContent({ onNavigate, hints = true }: { onNavigate?: () => void; hints?: boolean }) {
  const user = currentUser()
  const groups = navFor(user.roles)
  const { data: summary } = useQuery({ queryKey: ['summary'], queryFn: api.summary })
  const { pathname } = useLocation()

  const counts = (summary ?? {}) as Record<string, number>
  const activeGroup = locate(pathname)?.group.label
  const { open, set } = useOpenGroup(activeGroup)

  return (
    <nav className="flex flex-col gap-0.5 px-2.5 py-3">
      {groups.map((g) => (
        <NavGroupBlock
          key={g.label}
          group={g}
          counts={counts}
          isOpen={open === g.label}
          isActive={g.label === activeGroup}
          onToggle={(next) => set(g.label, next)}
          onNavigate={onNavigate}
          hints={hints}
        />
      ))}
    </nav>
  )
}

function NavGroupBlock({
  group, counts, isOpen, isActive, onToggle, onNavigate, hints,
}: {
  group: NavGroup
  counts: Record<string, number>
  hints: boolean
  isOpen: boolean
  isActive: boolean
  onToggle: (next: boolean) => void
  onNavigate?: () => void
}) {
  // When the group is closed, its pending work still has to be visible somewhere.
  const pending = group.items.reduce((n, i) => n + (i.badgeKey ? (counts[i.badgeKey] ?? 0) : 0), 0)

  const trigger = (
    <CollapsibleTrigger
      className={cn(
        'group/head hover:bg-sidebar-accent/60 flex w-full items-center gap-2 rounded-md px-2 py-1.5 text-left transition-colors',
        isActive ? 'text-foreground' : 'text-muted-foreground',
      )}
    >
      <group.icon className={cn('size-4 shrink-0', isActive && 'text-primary')} />
      <span className="flex-1 truncate text-[13px] font-semibold tracking-tight">{group.label}</span>
      {!isOpen && pending > 0 && (
        <span className="bg-primary size-1.5 shrink-0 rounded-full" aria-label={`${pending} items need attention`} />
      )}
      <ChevronDown className={cn('size-3.5 shrink-0 opacity-50 transition-transform', !isOpen && '-rotate-90')} />
    </CollapsibleTrigger>
  )

  return (
    <Collapsible open={isOpen} onOpenChange={onToggle}>
      {/* On touch, a tooltip on the trigger fires on tap and covers the menu — the hint sits in the sidebar footer instead. */}
      {hints ? (
        <Tooltip>
          <TooltipTrigger asChild>{trigger}</TooltipTrigger>
          <TooltipContent side="right" className="max-w-56">{group.hint}</TooltipContent>
        </Tooltip>
      ) : (
        trigger
      )}

      <CollapsibleContent className="overflow-hidden data-[state=closed]:animate-collapsible-up data-[state=open]:animate-collapsible-down">
        <ul className="mt-0.5 mb-1.5 space-y-0.5">
          {group.items.map((it) => {
            const badge = it.badgeKey ? counts[it.badgeKey] : undefined
            return (
              <li key={it.to}>
                <NavLink
                  to={it.to}
                  end={it.to === '/inbound' || it.to === '/verification'}
                  onClick={onNavigate}
                  className={({ isActive: on }) =>
                    cn(
                      'relative flex items-center gap-2 rounded-md py-1.5 pr-2 text-sm transition-colors',
                      it.child ? 'ml-[1.4rem] border-l pl-3.5' : 'pl-2',
                      on
                        ? 'bg-sidebar-accent text-sidebar-accent-foreground font-medium'
                        : 'text-muted-foreground hover:bg-sidebar-accent/50 hover:text-foreground',
                    )
                  }
                >
                  {!it.child && <it.icon className="size-4 shrink-0 opacity-70" />}
                  <span className="flex-1 truncate">{it.label}</span>
                  {badge !== undefined && badge > 0 && (
                    <Badge variant="secondary" className="h-5 shrink-0 px-1.5 text-[10px] tabular-nums">{badge}</Badge>
                  )}
                </NavLink>
              </li>
            )
          })}
        </ul>
      </CollapsibleContent>
    </Collapsible>
  )
}

export function ConsoleShell() {
  const user = currentUser()
  const navigate = useNavigate()
  const qc = useQueryClient()
  const { pathname } = useLocation()
  const [mobileOpen, setMobileOpen] = useState(false)
  const { theme, toggle } = useTheme()
  const { open, setOpen } = useCommandK()

  const signOut = async () => { await logout(); navigate('/login') }

  const switchRole = async (email: string, label: string) => {
    const next = await login(email, 'demo1234')
    qc.clear()
    // Roles see different sections — land them somewhere their sidebar actually reaches.
    navigate(landingFor(next.roles))
    toast.success(`Now viewing as ${label}`, { description: 'The sidebar and available actions changed with the role.' })
  }

  const here = locate(pathname)

  return (
    <div className="flex min-h-screen flex-col">
      <header className="bg-background/95 sticky top-0 z-40 flex h-14 shrink-0 items-center gap-3 border-b px-3 backdrop-blur md:px-4">
        <Sheet open={mobileOpen} onOpenChange={setMobileOpen}>
          <SheetTrigger asChild>
            <Button variant="ghost" size="icon" className="lg:hidden"><Menu className="size-5" /></Button>
          </SheetTrigger>
          <SheetContent side="left" className="w-72 overflow-y-auto p-0">
            <SheetTitle className="sr-only">Navigation</SheetTitle>
            <div className="flex h-14 items-center gap-2 border-b px-4"><Logo /></div>
            <SidebarContent onNavigate={() => setMobileOpen(false)} hints={false} />
          </SheetContent>
        </Sheet>

        <Link to="/board" className="flex items-center gap-2"><Logo /></Link>

        <button
          onClick={() => setOpen(true)}
          className="text-muted-foreground hover:bg-accent hover:text-foreground ml-2 hidden max-w-sm flex-1 items-center gap-2 rounded-md border px-3 py-1.5 text-sm transition-colors md:flex"
        >
          <Search className="size-3.5" />
          <span>Search or jump to…</span>
          <kbd className="bg-muted ml-auto rounded px-1.5 py-0.5 font-mono text-[10px]">⌘K</kbd>
        </button>

        <Button variant="ghost" size="icon" className="md:hidden" onClick={() => setOpen(true)} title="Search">
          <Search className="size-4" />
        </Button>

        <div className="ml-auto flex items-center gap-1.5">
          <Button variant="ghost" size="sm" asChild className="hidden sm:inline-flex">
            <Link to="/showcase"><Sparkles className="size-3.5" /> How this works</Link>
          </Button>
          <Button variant="ghost" size="icon" asChild title="Candidate app">
            <Link to="/app"><Smartphone className="size-4" /></Link>
          </Button>
          <Button variant="ghost" size="icon" onClick={toggle} title={theme === 'dark' ? 'Switch to light' : 'Switch to dark'}>
            {theme === 'dark' ? <Sun className="size-4" /> : <Moon className="size-4" />}
          </Button>
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="ghost" className="h-9 gap-2 px-2">
                <Avatar className="size-7"><AvatarFallback className="bg-primary/10 text-primary text-xs">{initials(user.fullName)}</AvatarFallback></Avatar>
                <span className="hidden text-left leading-tight sm:block">
                  <span className="block text-sm font-medium">{user.fullName}</span>
                  <span className="text-muted-foreground block text-[11px]">{ROLE_LABEL[user.roles[0]]}</span>
                </span>
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-72">
              <DropdownMenuLabel>
                <p className="font-medium">{user.fullName}</p>
                <p className="text-muted-foreground text-xs font-normal">{user.email}</p>
                <p className="text-muted-foreground mt-1 text-xs font-normal">{user.roles.map((r) => ROLE_LABEL[r]).join(' · ')}</p>
              </DropdownMenuLabel>
              <DropdownMenuSeparator />
              <DropdownMenuLabel className="text-muted-foreground flex items-center gap-1.5 text-[11px] font-normal">
                <UserCog className="size-3.5" /> View as another role
              </DropdownMenuLabel>
              {DEMO_LOGINS.map((d) => (
                <DropdownMenuItem
                  key={d.email}
                  onSelect={() => switchRole(d.email, d.label)}
                  className={cn('text-sm', d.email === user.email && 'bg-accent')}
                >
                  <span className="flex-1">{d.label}</span>
                  {d.email === user.email && <span className="text-muted-foreground text-[10px]">current</span>}
                </DropdownMenuItem>
              ))}
              <DropdownMenuSeparator />
              <DropdownMenuItem asChild><Link to="/l"><ExternalLink className="size-4" /> Client link pages</Link></DropdownMenuItem>
              <DropdownMenuItem asChild><Link to="/portal"><ExternalLink className="size-4" /> Client portal</Link></DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuItem onClick={signOut}><LogOut className="size-4" /> Sign out</DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </header>

      <div className="flex flex-1">
        <aside className="bg-sidebar scrollbar-thin sticky top-14 hidden h-[calc(100vh-3.5rem)] w-64 shrink-0 flex-col overflow-y-auto border-r lg:flex">
          <SidebarContent />
          {here && (
            <p className="text-muted-foreground mt-auto border-t px-4 py-3 text-[11px] leading-relaxed">
              {here.group.hint}
            </p>
          )}
        </aside>
        <main className="min-w-0 flex-1 px-4 py-5 md:px-6 md:py-6">
          <Outlet />
        </main>
      </div>

      <GlobalSearch open={open} setOpen={setOpen} />
    </div>
  )
}

function Logo() {
  return (
    <span className="flex items-center gap-2">
      <span className="bg-primary text-primary-foreground flex size-7 items-center justify-center rounded-md text-xs font-bold">A</span>
      <span className="text-sm font-semibold tracking-tight">Apollo GWD</span>
    </span>
  )
}

function GlobalSearch({ open, setOpen }: { open: boolean; setOpen: (v: boolean) => void }) {
  const navigate = useNavigate()
  const user = currentUser()
  const pages = useMemo(() => navSearchItems(user.roles), [user.roles])
  const { data: reqs } = useQuery({ queryKey: ['requisitions'], queryFn: api.requisitions, enabled: open })
  const { data: cands } = useQuery({ queryKey: ['candidates', {}], queryFn: () => api.candidates({}), enabled: open })
  const { data: clients } = useQuery({ queryKey: ['clients'], queryFn: api.clients, enabled: open })

  const go = (to: string) => { setOpen(false); navigate(to) }

  return (
    <CommandDialog open={open} onOpenChange={setOpen}>
      <CommandInput placeholder="Jump to a screen, or search a requisition, candidate or client…" />
      <CommandList className="max-h-[60vh]">
        <CommandEmpty>
          Nothing matched. Try a screen name like “invoices”, a reference like REQ-2026, or a person’s name.
        </CommandEmpty>

        <CommandGroup heading="Go to">
          {pages.map((p) => (
            <CommandItem key={p.to} value={`${p.group} ${p.label} ${p.keywords ?? ''}`} onSelect={() => go(p.to)}>
              <p.icon className="text-muted-foreground size-4" />
              <span>{p.label}</span>
              <span className="text-muted-foreground ml-auto text-xs">{p.group}</span>
            </CommandItem>
          ))}
        </CommandGroup>

        <CommandSeparator />

        <CommandGroup heading="Requisitions">
          {reqs?.slice(0, 6).map((r) => (
            <CommandItem key={r.id} value={`${r.reference} ${r.roleTitle}`} onSelect={() => go(`/requisitions/${r.id}`)}>
              <span className="font-mono text-xs">{r.reference}</span>
              <span className="text-muted-foreground">· {r.roleTitle}</span>
            </CommandItem>
          ))}
        </CommandGroup>
        <CommandGroup heading="Candidates">
          {cands?.slice(0, 6).map((c) => (
            <CommandItem key={c.id} value={c.fullName} onSelect={() => go(`/candidates/${c.id}`)}>
              {c.fullName} <span className="text-muted-foreground">· {c.city}</span>
            </CommandItem>
          ))}
        </CommandGroup>
        <CommandGroup heading="Clients">
          {clients?.slice(0, 5).map((c) => (
            <CommandItem key={c.id} value={c.tradingName} onSelect={() => go(`/clients/${c.id}`)}>{c.tradingName}</CommandItem>
          ))}
        </CommandGroup>
      </CommandList>

      <div className="text-muted-foreground flex items-center gap-3 border-t px-3 py-2 text-[11px]">
        <span className="flex items-center gap-1"><ArrowUp className="size-3" /><ArrowDown className="size-3" /> navigate</span>
        <span className="flex items-center gap-1"><CornerDownLeft className="size-3" /> open</span>
        <span className="ml-auto">esc to close</span>
      </div>
    </CommandDialog>
  )
}
