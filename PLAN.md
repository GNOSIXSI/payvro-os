# PLAN — PAYVRO OS

One file per work package in `docs/wp/`. This file is the order and the checkpoints. What happened day by day is in `docs/bitacora/`.

## Where it stands

| Piece | State |
|---|---|
| Panel, payment page, DEMO engine with verification and a single release per cobro | Done and tested end to end in DEMO |
| LIVE connection by CoDi QR, read-verified against pey | Done; no real LIVE charge has been made |
| Verification hardening, LIVE owner enrolment, pause of charges | Merged to `main` |
| Webhook route | Designed, **not implemented**. Detection today is the sondeo (the open payment page) plus the periodic sweep |

## Work packages

| WP | Title | Depends on | State |
|---|---|---|---|
| WP-OS-01 | Skeleton, gates and contract | — | Done |
| WP-OS-02 | DEMO engine: states, bitácora, idempotency, simulator | 01 | Done |
| WP-OS-03 | pey LIVE: client, verification, sondeo, sweep per intento | 02 | Done |
| WP-OS-04 | Payment page and panel "Pedido que se libera" | 01 | Done |
| WP-OS-05 | Integration, E2E in DEMO and install by prompt | 02, 04 | Done |
| WP-OS-06 | DEMO + LIVE deployment and the $0.01 charge | 03, 05 | LIVE charge pending |
| WP-OS-07 | Doorbell and listing sweep: signed webhook and transaction cursor | 03 | Not started |
| WP-OS-08 | Review queue, expiry, cancellation | 03 | Partly done (pause of charges merged) |
| WP-OS-09 | Counter: fixed-price CoDi QR with several payments | 07 | Not started |
| WP-OS-10 | Hardening: limits, CSP, dependency audit, log redaction | 05 | Partly done |
| WP-OS-11 | Versioned engine: manifest, tag and contract for downstream copies | 07 | Not started |
| WP-OS-12 | Templates "Anticipo de cita" and "Cotización que arranca" | 08 | Not started |
| WP-OS-13 | Agent access: scoped tokens and a charges API | 08, 10 | Not started |

Not yet written as WPs: notifications to the payer, export of the day's cut, and the MCP hookup (the MCP lives in its own repo).

## Stacking and merges

A dependent WP may branch from its predecessor's branch once that branch passes `npm run gate` and has a reviewer verdict. Merges to `main` happen in dependency order, each with `VISTO-BUENO <sha>` (`AGENTS.md` §3).

## Gates (every PR)

`npm run gate` = typecheck → lint → unit and convex-test → audit → public-repo check → build → bundle check → Playwright E2E in DEMO → bundle check → gitleaks. Plus: each new test seen failing first, a reviewer from another vendor, and the owner's `VISTO-BUENO <sha>` to merge. Details: `AGENTS.md` §3.

## Open questions that change this plan

Facts we do not have yet. Each names who can answer and what it blocks.

| # | Question | Who | Blocks |
|---|---|---|---|
| 1 | Can a pey payment link be limited to CoDi? The API has no such field and the example lists `CARD`. Today a card payment goes to `en_revision`. | pey | Verification policy |
| 2 | pey rate limits. The sondeo polls every 1.5–2 s per watched cobro. | pey | WP-OS-03 defaults |
| 3 | How is a webhook endpoint registered, and are the event names in `CONTEXT.md` §6 current? | pey / docs.pey.mx | WP-OS-07 |
| 4 | Does a transaction name its receiving account anywhere? | pey | Stronger destination check |

## Risks

| Risk | Signal | Response |
|---|---|---|
| A real pey account behaves differently from the spec (there is no sandbox) | First LIVE GET returns an unexpected shape | Schema validation fails closed → cobro stays `esperando_pago`; record the real shape in `CONTEXT.md`, adjust `cliente.ts`. |
| pey throttles polling | 429 during the sondeo | Back-off is built in; raise the interval; rely on the sweep. |
| A builder touches the engine and the UI in one PR | Diff crosses `ARCHITECTURE.md` §3 boundaries | Reviewer blocks; split. |
| Secrets or account data leak into the public repo | gitleaks hit, or a CLABE-shaped number in a diff | Stop, rotate at the provider, rewrite the branch before it is merged. Never "fix forward" on `main`. |
| DEMO deployment is abused | Row count spikes | Rate limit + 24 h purge are in WP-OS-02; pause the deployment if needed. |
| Shared Convex dev deployment between worktrees | A builder's functions disappear mid-run | One dev deployment per worktree (`AGENTS.md` §8). |
