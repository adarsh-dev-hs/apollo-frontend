import { useState } from 'react'
import { useNavigate, Link } from 'react-router-dom'
import { appApi, APP_DEMO, hasCandidateSession } from '@/mocks/api'
import { AppScreen } from '@/components/layout/MobileFrame'
import { DemoCredentials } from '@/components/common/DemoCredentials'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Checkbox } from '@/components/ui/checkbox'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { AlertCircle, ArrowRight, Stethoscope, ShieldCheck } from 'lucide-react'
import { CATEGORY_LABEL } from '@/lib/format'
import type { CandidateCategory } from '@/types'

export function AppLanding() {
  const nav = useNavigate()
  return (
    <AppScreen padded={false}>
      <div className="from-primary/12 flex min-h-full flex-col bg-gradient-to-b to-transparent px-6 pt-16 pb-8">
        <div className="bg-primary text-primary-foreground mb-6 flex size-14 items-center justify-center rounded-2xl">
          <Stethoscope className="size-7" />
        </div>
        <h1 className="text-3xl font-semibold tracking-tight">Apollo for<br />healthcare professionals</h1>
        <p className="text-muted-foreground mt-3 text-sm leading-relaxed">
          Find permanent roles and shifts, keep your credentials current, and check in when you arrive.
        </p>
        <ul className="mt-6 space-y-3">
          {[
            ['Shifts near you', 'Accept in a tap, with clashes blocked'],
            ['One profile', 'Your credentials verified once, used everywhere'],
            ['Check in on shift', 'Works even with no signal'],
          ].map(([t, s]) => (
            <li key={t} className="flex gap-3">
              <span className="bg-primary mt-1.5 size-1.5 shrink-0 rounded-full" />
              <div><p className="text-sm font-medium">{t}</p><p className="text-muted-foreground text-xs">{s}</p></div>
            </li>
          ))}
        </ul>
        <div className="mt-auto space-y-2.5 pt-8">
          <Button className="w-full" size="lg" onClick={() => nav('/app/signup')}>Create an account</Button>
          <Button variant="outline" className="w-full" size="lg" onClick={() => nav('/app/login')}>
            {hasCandidateSession() ? 'Continue' : 'I already have an account'}
          </Button>
        </div>
      </div>
    </AppScreen>
  )
}

export function AppLogin() {
  const nav = useNavigate()
  const [step, setStep] = useState<'phone' | 'otp'>('phone')
  const [phone, setPhone] = useState(APP_DEMO.phone)
  const [otp, setOtp] = useState('')
  const [err, setErr] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)

  const sendOtp = async () => {
    setBusy(true); setErr(null)
    try { await appApi.requestOtp(phone); setStep('otp') }
    catch (e) { setErr((e as Error).message) } finally { setBusy(false) }
  }
  const verify = async () => {
    setBusy(true); setErr(null)
    try { await appApi.verifyOtp(otp); nav('/app/home') }
    catch (e) { setErr((e as Error).message) } finally { setBusy(false) }
  }

  return (
    <AppScreen title="Sign in" back="/app">
      {step === 'phone' ? (
        <div className="space-y-4">
          <p className="text-muted-foreground text-sm">We will send a one-time code. No password to remember.</p>
          <div className="space-y-1.5">
            <Label htmlFor="phone">Mobile number</Label>
            <Input id="phone" inputMode="tel" value={phone} onChange={(e) => setPhone(e.target.value)} className="h-12 text-base" />
          </div>
          {err && <Alert variant="destructive"><AlertCircle className="size-4" /><AlertDescription>{err}</AlertDescription></Alert>}
          <Button className="w-full" size="lg" onClick={sendOtp} disabled={busy}>{busy ? 'Sending…' : 'Send code'} <ArrowRight className="size-4" /></Button>
          <DemoCredentials
            tone="key"
            rows={[{ label: 'Mobile', value: APP_DEMO.phone }, { label: 'Code', value: APP_DEMO.otp, hint: 'on the next screen' }]}
            note="The code is delivered over SMS with WhatsApp as a fallback. Requests are rate-limited per number, and a number already registered routes to sign-in rather than creating a duplicate."
          />
        </div>
      ) : (
        <div className="space-y-4">
          <p className="text-muted-foreground text-sm">Enter the 6-digit code sent to {phone}.</p>
          <div className="space-y-1.5">
            <Label htmlFor="otp">Verification code</Label>
            <Input id="otp" inputMode="numeric" maxLength={6} value={otp} onChange={(e) => setOtp(e.target.value)} className="h-14 text-center font-mono text-2xl tracking-[0.4em]" placeholder="······" />
          </div>
          {err && <Alert variant="destructive"><AlertCircle className="size-4" /><AlertDescription>{err}</AlertDescription></Alert>}
          <Button className="w-full" size="lg" onClick={verify} disabled={busy}>{busy ? 'Checking…' : 'Verify and continue'}</Button>
          <button onClick={() => setStep('phone')} className="text-muted-foreground w-full text-center text-sm">Change number</button>
          <DemoCredentials tone="key" rows={[{ label: 'Code', value: APP_DEMO.otp }]} note="Resend is rate-limited and the code expires. Sessions stay long-lived with silent refresh, because a low-engagement base should not be forced to sign in often." />
        </div>
      )}
    </AppScreen>
  )
}

export function AppSignup() {
  const nav = useNavigate()
  const [step, setStep] = useState(1)
  const [phone, setPhone] = useState(APP_DEMO.phone)
  const [otp, setOtp] = useState('')
  const [category, setCategory] = useState<CandidateCategory>('nurse')
  const [consent, setConsent] = useState(false)
  const [checks, setChecks] = useState(false)
  const [err, setErr] = useState<string | null>(null)

  const finish = async () => {
    setErr(null)
    try { await appApi.verifyOtp(otp); nav('/app/home') }
    catch (e) { setErr((e as Error).message) }
  }

  return (
    <AppScreen title="Create your account" back="/app" subtitle={`Step ${step} of 3`}>
      <div className="bg-muted mb-5 h-1 overflow-hidden rounded-full">
        <div className="bg-primary h-full rounded-full transition-all" style={{ width: `${(step / 3) * 100}%` }} />
      </div>

      {step === 1 && (
        <div className="space-y-4">
          <div className="space-y-1.5">
            <Label>Mobile number</Label>
            <Input inputMode="tel" value={phone} onChange={(e) => setPhone(e.target.value)} className="h-12 text-base" />
          </div>
          <div className="space-y-2">
            <Label>What do you do?</Label>
            <div className="grid gap-2">
              {(['nurse', 'doctor', 'allied_health'] as const).map((c) => (
                <button
                  key={c}
                  onClick={() => setCategory(c)}
                  className={`rounded-lg border p-3 text-left transition-colors ${category === c ? 'border-primary bg-accent' : ''}`}
                >
                  <p className="text-sm font-medium">{CATEGORY_LABEL[c]}</p>
                  <p className="text-muted-foreground text-xs">
                    {c === 'nurse' ? 'We will ask for your specialty and acuity' : c === 'doctor' ? 'We will ask for specialty, case-mix and grade' : 'We will ask for discipline, equipment and technique'}
                  </p>
                </button>
              ))}
            </div>
          </div>
          <Button className="w-full" size="lg" onClick={() => setStep(2)}>Continue</Button>
          <DemoCredentials rows={[{ label: 'Mobile', value: APP_DEMO.phone }]} note="Your category decides which extra fields the profile asks for. Those fields are exactly what recruiters rank on." />
        </div>
      )}

      {step === 2 && (
        <div className="space-y-4">
          <div className="bg-muted/50 rounded-lg border p-4">
            <ShieldCheck className="text-primary mb-2 size-5" />
            <p className="text-sm font-medium">Before we store anything</p>
            <p className="text-muted-foreground mt-1 text-xs leading-relaxed">
              Apollo needs your consent to hold your personal data, and separately to run verification checks
              against the nursing and medical councils. Your data stays in India and never leaves the Mumbai region.
            </p>
          </div>
          <label className="flex cursor-pointer items-start gap-3 rounded-lg border p-3">
            <Checkbox checked={consent} onCheckedChange={(v) => setConsent(!!v)} className="mt-0.5" />
            <span className="text-sm">I consent to Apollo holding my personal data <span className="text-muted-foreground block text-xs">Notice v2 · you can withdraw this later in your profile</span></span>
          </label>
          <label className="flex cursor-pointer items-start gap-3 rounded-lg border p-3">
            <Checkbox checked={checks} onCheckedChange={(v) => setChecks(!!v)} className="mt-0.5" />
            <span className="text-sm">I consent to verification checks <span className="text-muted-foreground block text-xs">Council registration, Aadhaar, PAN — no check runs without this</span></span>
          </label>
          <Button className="w-full" size="lg" disabled={!consent || !checks} onClick={() => setStep(3)}>Continue</Button>
          <DemoCredentials tone="tip" rows={[{ label: 'Tick', value: 'both boxes' }]} note="Consent is captured before any personal data is stored, and separately before any verification check is dispatched — the adapter layer refuses to call a registry without it." />
        </div>
      )}

      {step === 3 && (
        <div className="space-y-4">
          <p className="text-muted-foreground text-sm">Enter the 6-digit code we sent to {phone}.</p>
          <Input inputMode="numeric" maxLength={6} value={otp} onChange={(e) => setOtp(e.target.value)} className="h-14 text-center font-mono text-2xl tracking-[0.4em]" placeholder="······" />
          {err && <Alert variant="destructive"><AlertCircle className="size-4" /><AlertDescription>{err}</AlertDescription></Alert>}
          <Button className="w-full" size="lg" onClick={finish}>Create account</Button>
          <DemoCredentials tone="key" rows={[{ label: 'Code', value: APP_DEMO.otp }]} />
        </div>
      )}

      <p className="text-muted-foreground mt-6 text-center text-xs">
        Already registered? <Link to="/app/login" className="text-primary underline">Sign in</Link>
      </p>
    </AppScreen>
  )
}
