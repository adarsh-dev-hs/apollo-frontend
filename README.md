# Apollo Knowledge GWD — frontend prototype

The complete frontend for the Apollo healthcare talent platform, built against the specifications in
[`../../docs`](../../docs). **There is no backend.** Every response comes from an in-memory mock API
with simulated latency, and every interaction mutates that store — so what you change persists for the
session and shows up everywhere else it should.

```bash
npm install
npm run dev     # http://localhost:5173
```

## Four surfaces, one app

| Surface | Routes | What it is |
|---|---|---|
| **Ops console** | `/board`, `/requisitions`, `/candidates`, … | Where Apollo works. ~55 screens across demand, candidates, matching, selection, placement, engagement, billing, reporting, clients, workforce and admin. |
| **Candidate app** | `/app/*` | React Native in production; here as **mobile-dimension routes**. On a desktop it renders inside a phone frame; open the same route on a real phone and the frame drops away and the screens fill the viewport. |
| **Client link pages** | `/l`, `/l/:token` | The entire client relationship in Release 1 — tokenised, no login, one record, one action. Mobile-first, because they arrive over WhatsApp. |
| **Client portal** | `/portal/*` | The Phase 6 client login. |

Start at **`/showcase`** (Prototype guide in the header) for four journeys worth clicking through.

## Credentials

Every form in the app carries a **demo credentials banner** underneath it telling you exactly what to
type. The main ones:

| Surface | Sign in with |
|---|---|
| Ops console | `priya.nair@apollogwd.in` · `demo1234` — or any of six roles listed on the login page |
| Candidate app | `+91 99400 21188` · code `445566` |
| Client portal | `latha.venkatesh@apollochennai.in` · `portal1234` |
| Client links | Nothing — that is the point of them |

Roles change what you see. `finance` gets invoices, billing evidence and receivables but no recruiter
actions; `verification` gets the queue but no billing; `platform_admin` gets settings, channels,
templates, weights, registries and jobs.

## What actually works

Interactions are real against the mock store, including the rules the specification cares about:

- **Hold a requisition** → the aging clock stops. Release it → aging resumes from where it stopped, not from zero.
- **Close a requisition without a reason** → refused. Close reasons are structured, hold reasons are optional.
- **Answer a day-90 client link** → an immutable retention record and a billing trigger appear in the console.
- **Raise the same invoice twice** → the second is refused.
- **Accept two shifts on the same day in the app** → the clash is blocked.
- **Check in with "no signal" on** → it queues, then syncs with the original timestamp.
- **Approve a workforce request you raised** → refused; the raiser can never be the approver.
- **Day 30 and day 60 links** → cannot reach the billing path, and the flag that would allow it is disabled.
- **Enable a cadence segment** → the projected monthly message volume and cost is shown *before* you enable it.

Screens also carry the five states the specification requires: loading skeletons, purposeful empty
states, error states with a correlation id, no-permission pages, and row-level partial-failure reporting.

## Stack

React 19 · Vite · TypeScript · Tailwind v4 · shadcn/ui · TanStack Query · React Router · Recharts · Lucide.

## Where the mock data lives

```
src/mocks/seed.ts    Deterministic dataset — 8 clients, 26 requisitions, 48 candidates,
                     16 placements, 12 timesheets, invoices, links, messages, jobs…
src/mocks/api.ts     The fake API: reads, mutations, sessions, and the candidate/portal APIs.
src/types.ts         Domain types, mirroring docs/00-foundation/00-03-domain-model.md
```

`api.ts` is the whole integration surface. The function shapes already match the documented API
contract in `docs/01-standards/01-04-api-contract.md`, so wiring the real backend means replacing the
bodies of those functions with `fetch()` calls — no screen changes.

```ts
// today
async board(filters) { await wait(); return db.requisitions.filter(…) }

// with a backend
async board(filters) { return http.get('/v1/board', { params: filters }) }
```

## Notes

- Refreshing the page resets the data to its seed. Sessions persist in `localStorage`.
- Charts use representative figures rather than computed history.
- Nothing leaves the browser: no messages, calls, documents or payments are real.
- Screens carry short notes explaining *why* the UI behaves as it does, traced back to the specification —
  those are prototype scaffolding and would come out before production.
