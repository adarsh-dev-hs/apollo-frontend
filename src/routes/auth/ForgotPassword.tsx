import { useState } from 'react'
import { Link } from 'react-router-dom'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { DemoCredentials } from '@/components/common/DemoCredentials'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { CheckCircle2, ArrowLeft } from 'lucide-react'

export default function ForgotPassword() {
  const [sent, setSent] = useState(false)
  const [email, setEmail] = useState('priya.nair@apollogwd.in')
  return (
    <div className="flex min-h-dvh items-center justify-center px-5 py-10">
      <div className="w-full max-w-md">
        <Link to="/login" className="text-muted-foreground hover:text-foreground mb-6 inline-flex items-center gap-1.5 text-sm">
          <ArrowLeft className="size-4" /> Back to sign in
        </Link>
        <h1 className="text-2xl font-semibold tracking-tight">Forgot password</h1>
        <p className="text-muted-foreground mt-1 text-sm">
          We will send a reset link that works once and expires.
        </p>
        {sent ? (
          <Alert className="mt-6">
            <CheckCircle2 className="size-4" />
            <AlertDescription>
              If an account exists for {email}, a reset link is on its way. The response is the same either
              way, so this page never reveals whether an address is registered.
            </AlertDescription>
          </Alert>
        ) : (
          <form onSubmit={(e) => { e.preventDefault(); setSent(true) }} className="mt-6 space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="email">Email address</Label>
              <Input id="email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} />
            </div>
            <Button type="submit" className="w-full">Send reset link</Button>
          </form>
        )}
        <DemoCredentials
          className="mt-5"
          rows={[{ label: 'Email', value: 'priya.nair@apollogwd.in', hint: 'or any @apollogwd.in address' }]}
          note="No email is actually sent in this prototype. The reset link is single-use and expiring in the real build."
        />
      </div>
    </div>
  )
}
