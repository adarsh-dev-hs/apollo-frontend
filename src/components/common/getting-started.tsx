import { useState } from 'react'
import { Link } from 'react-router-dom'
import { Command, Search, UserCog, X, ArrowRight } from 'lucide-react'
import { Button } from '@/components/ui/button'

const KEY = 'apollo.orientation.dismissed'

const POINTS = [
  {
    icon: Search,
    title: 'This board is the starting point',
    body: 'Every live requisition, how long it has been open, and who is working it.',
  },
  {
    icon: Command,
    title: 'Press ⌘K to go anywhere',
    body: 'Jump to any screen by name, or pull up a requisition, candidate or client directly.',
  },
  {
    icon: UserCog,
    title: 'Switch role from your avatar',
    body: 'Finance, verification and recruiting each see a different console. Try one.',
  },
]

/**
 * Shown once, on the screen people land on. The platform has sixty screens and
 * eleven sections — a first-time reader needs to be told where the door is.
 */
export function GettingStarted() {
  const [dismissed, setDismissed] = useState(() => localStorage.getItem(KEY) === '1')
  if (dismissed) return null

  const close = () => { localStorage.setItem(KEY, '1'); setDismissed(true) }

  return (
    <div className="border-primary/25 bg-primary/[0.04] relative mb-5 rounded-lg border p-4">
      <button
        onClick={close}
        aria-label="Dismiss"
        className="text-muted-foreground hover:bg-accent hover:text-foreground absolute top-2.5 right-2.5 rounded-md p-1 transition-colors"
      >
        <X className="size-4" />
      </button>

      <p className="text-sm font-semibold">New here? Three things worth knowing.</p>

      <div className="mt-3 grid gap-3 sm:grid-cols-3">
        {POINTS.map((p) => (
          <div key={p.title} className="flex gap-2.5">
            <p.icon className="text-primary mt-0.5 size-4 shrink-0" />
            <div className="min-w-0">
              <p className="text-sm font-medium leading-snug">{p.title}</p>
              <p className="text-muted-foreground mt-0.5 text-xs leading-relaxed">{p.body}</p>
            </div>
          </div>
        ))}
      </div>

      <div className="mt-3.5 flex flex-wrap items-center gap-2">
        <Button size="sm" variant="outline" asChild>
          <Link to="/showcase">See the full walkthrough <ArrowRight className="size-3.5" /></Link>
        </Button>
        <Button size="sm" variant="ghost" onClick={close} className="text-muted-foreground">Got it</Button>
      </div>
    </div>
  )
}
