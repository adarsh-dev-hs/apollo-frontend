import { useState } from 'react'
import { useNavigate, Link } from 'react-router-dom'
import { login, DEMO_LOGINS } from '@/mocks/api'
import { landingFor } from '@/components/layout/nav'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Card, CardContent } from '@/components/ui/card'
import { DemoCredentials } from '@/components/common/DemoCredentials'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { AlertCircle, ArrowRight, Smartphone, Link2, Building2 } from 'lucide-react'
import { useTheme } from '@/hooks/use-theme'

export default function Login() {
  const nav = useNavigate()
  useTheme()
  const [email, setEmail] = useState('priya.nair@apollogwd.in')
  const [password, setPassword] = useState('demo1234')
  const [err, setErr] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)

  const submit = async (e: React.FormEvent) => {
    e.preventDefault()
    setBusy(true); setErr(null)
    try { const u = await login(email, password); nav(landingFor(u.roles)) }
    catch (ex) { setErr((ex as Error).message) } finally { setBusy(false) }
  }

  return (
    <div className="grid min-h-dvh lg:grid-cols-2">
      <div className="flex items-center justify-center px-5 py-10">
        <div className="w-full max-w-md">
          <div className="mb-7 flex items-center gap-2.5">
            <span className="bg-primary text-primary-foreground flex size-9 items-center justify-center rounded-lg text-sm font-bold">A</span>
            <div>
              <p className="font-semibold leading-tight">Apollo Knowledge GWD</p>
              <p className="text-muted-foreground text-xs">Ops console</p>
            </div>
          </div>

          <h1 className="text-2xl font-semibold tracking-tight">Sign in</h1>
          <p className="text-muted-foreground mt-1 text-sm">
            Apollo internal users only. Candidates sign in on the app with a phone number; clients have no login until the portal ships.
          </p>

          <form onSubmit={submit} className="mt-6 space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="email">Email address</Label>
              <Input id="email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="username" />
            </div>
            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <Label htmlFor="password">Password</Label>
                <Link to="/forgot-password" className="text-muted-foreground hover:text-foreground text-xs">Forgot password?</Link>
              </div>
              <Input id="password" type="password" value={password} onChange={(e) => setPassword(e.target.value)} autoComplete="current-password" />
            </div>
            {err && (
              <Alert variant="destructive"><AlertCircle className="size-4" /><AlertDescription>{err}</AlertDescription></Alert>
            )}
            <Button type="submit" className="w-full" disabled={busy}>
              {busy ? 'Signing in…' : 'Sign in'} <ArrowRight className="size-4" />
            </Button>
          </form>

          <DemoCredentials
            className="mt-5"
            tone="key"
            title="Demo credentials — pick a role to see"
            rows={DEMO_LOGINS.map((d) => ({ label: d.label, value: d.email, hint: d.hint }))}
            note="Password for every account is demo1234. Roles change what the sidebar shows and what you can do — finance sees invoices and evidence but no recruiter actions, verification sees the queue but not billing."
          />

          <div className="mt-5 grid gap-2 sm:grid-cols-3">
            <Button variant="outline" size="sm" asChild><Link to="/app"><Smartphone className="size-3.5" /> Candidate app</Link></Button>
            <Button variant="outline" size="sm" asChild><Link to="/l"><Link2 className="size-3.5" /> Client links</Link></Button>
            <Button variant="outline" size="sm" asChild><Link to="/portal"><Building2 className="size-3.5" /> Client portal</Link></Button>
          </div>
        </div>
      </div>

      <div className="bg-muted/50 hidden items-center justify-center border-l p-10 lg:flex">
        <div className="max-w-md">
          <p className="text-primary text-xs font-semibold tracking-wide uppercase">Prototype · mock data</p>
          <h2 className="mt-2 text-2xl font-semibold tracking-tight">
            Every screen in the six-month plan, clickable, with no backend behind it.
          </h2>
          <p className="text-muted-foreground mt-3 text-sm leading-relaxed">
            208 buildable items across 16 milestones, rendered as four surfaces: the Ops console, the
            candidate app, the tokenised client link pages and the client portal. Interactions mutate an
            in-memory store, so holding a requisition really does stop its aging clock and answering a
            day-90 link really does create a billing trigger.
          </p>
          <div className="mt-6 grid grid-cols-2 gap-3">
            {[
              ['Ops console', '60+ screens'],
              ['Candidate app', 'Phone dimensions'],
              ['Client links', 'No login, one action'],
              ['Client portal', 'Phase 6 preview'],
            ].map(([a, b]) => (
              <Card key={a} className="gap-0 py-3">
                <CardContent className="px-3.5">
                  <p className="text-sm font-medium">{a}</p>
                  <p className="text-muted-foreground text-xs">{b}</p>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}
