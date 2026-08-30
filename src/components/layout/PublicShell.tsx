import { Outlet } from 'react-router-dom'

/**
 * Client link pages. Mobile-first, single column, no navigation — the recipient
 * arrives from a WhatsApp message on a phone and has no account.
 */
export function PublicShell() {
  return (
    <div className="bg-muted/40 flex min-h-dvh flex-col">
      <div className="mx-auto flex w-full max-w-md flex-1 flex-col px-4 py-6">
        <header className="mb-5 flex items-center gap-2">
          <span className="bg-primary text-primary-foreground flex size-7 items-center justify-center rounded-md text-xs font-bold">A</span>
          <span className="text-sm font-semibold">Apollo Knowledge Services</span>
        </header>
        <Outlet />
        <footer className="text-muted-foreground mt-8 text-center text-[11px] leading-relaxed">
          You reached this page from a secure one-time link. No account or password is needed.
          <br />Questions? Reply to the message this link came from.
        </footer>
      </div>
    </div>
  )
}
