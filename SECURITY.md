# SECURITY — PAYVRO

PAYVRO decides when a business hands over goods. A wrong "paid" costs the business real money, so every input is hostile until pey confirms it.

Status: matches the code as of December 2026. No penetration test, provider certification, legal review, or independent audit has been done or is claimed. `npm run audit` is a dependency and bundle check, not that audit.

## 1. What we protect

| Asset | Why it matters |
|---|---|
| The decision "this cobro is paid" | A false positive releases goods for free. |
| The destination account | Redirecting it steals every future payment. |
| The pey API key | Lets its holder create charges and read every transaction of the business. |
| The bitácora | The business's evidence in a dispute. |
| Payer data | Minimal by design; bank data of payers is not stored. |

## 2. Trust boundaries

Browser → Next.js → Convex · Clerk → Convex (JWT) · Convex → pey (outbound, authenticated) · DEMO ↔ LIVE (separate deployments).

Nothing that crosses into Convex from a browser can set a payment state. This version has no webhook route, so a webhook body never reaches Convex.

## 3. Threat model (summary)

| # | Threat | Control | Test that must exist |
|---|---|---|---|
| T1 | Fake screenshot / "ya te pagué" | Release only after an authenticated GET to pey matches payable, base amount, currency, method and destination. | No public function can produce `pagado_verificado` (enumerate exports, call each with hostile args). |
| T2 | Forged webhook | No webhook route exists (`convex/http.ts` is absent). A body cannot be stored or treated as paid. A future route must verify Standard Webhooks and then GET pey (§6). | No HTTP action is registered. |
| T3 | Forged return URL or `?status=paid` | There is no return route. `urlsRetorno` is a string for pey, not a page that decides state. State is read from Convex only. | No public function produces `pagado_verificado` from a URL or query string. |
| T4 | Amount tampering | Amount is snapshotted server-side at creation; verification compares the transaction **base** in centavos. | Base 149.00 + fee 6.00 passes for a 14900 cobro; base 143.00 + fee 6.00 does not. |
| T5 | One payment used for two orders | Global unique claim on `peyTransactionId`. | Second cobro presenting the same transaction is refused. |
| T6 | Double charge on retry | Cobro and intento recorded before calling pey; unknown POST outcome is never retried; idempotency keys on every creating mutation. | Kill the action after pey answered: no second POST. Same key twice → same cobro. |
| T7 | Double payment of one cobro | Native CoDi QR with a fixed amount by default; a second distinct payment is recorded as duplicate and held for review, never released automatically. | Two paid transactions → one liberación, `alerta: pago_duplicado`, duplicate held for review. |
| T8 | Destination change | The account is deployment configuration. No function, UI or agent can write it. Account must be `ACTIVE`. | Grep-level test: no mutation writes a destination; `negocio.actualizarPerfil` rejects extra fields. |
| T9 | Stranger signs in and operates the business | LIVE requires a Clerk identity whose verified email is in `PAYVRO_OWNER_EMAILS`. Checked in every function, not in middleware. | A signed-in user outside the list gets `NO_AUTORIZADO` on every panel function, called directly. |
| T10 | Guessing another cobro's page | `cob_…` ids carry ≥ 128 bits; the public query returns a redacted view; unknown and malformed ids look the same. | Enumeration returns `null` uniformly; the payload has no key, account or internal id. |
| T11 | Secret leak | Key only in the Convex environment; never in the client bundle, a log, the bitácora or the repo. gitleaks in the gate. | Built client bundle contains no `PEY_` value; logging helpers redact; gitleaks passes on history. |
| T12 | DEMO/LIVE confusion | Mode is per deployment; the LIVE client refuses to construct in DEMO; `demo.*` refuses in LIVE; DEMO is tagged on every screen. | In DEMO, the injected `fetch` is never called. In LIVE, `demo.simularPago` throws. |
| T13 | SSRF / open redirect | Fixed pey host, redirects disabled, only `https://app.mipey.mx/payment-link/{id}` accepted as `urlPago`. `urlsRetorno` is either `${PAYVRO_PUBLIC_URL}/pagar/{id}` or the placeholder `https://example.invalid/volver`. That placeholder is not a route. | Evil host, userinfo, scheme, and path variants are rejected. |
| T14 | Injection through `concepto` or pey text | Rendered as text; never interpreted; pey free text is not stored. | Script payload in `concepto` renders inert. |
| T15 | Abuse of public endpoints | Fixed-window limits in `convex/motor/limites.ts`. Caps on assistant sessions in `convex/agente.ts`. Bounded sondeo. No webhook route to flood. | Burst over the limit → `DEMASIADAS_SOLICITUDES`. |
| T16 | Log tampering | Bitácora is insert-only; written in the same transaction as the state change. | No exported function patches or deletes it; state change without entry is impossible in tests. |
| T17 | Dependency compromise | Lockfile, pinned exact versions, `npm ci`, and `npm run audit` (`scripts/revisar-bundle.mjs --audit`) inside `npm run gate`. | The gate fails when the audit script fails. |
| T18 | Card payment through a link, later reversed | Only `CODI` transactions release automatically; others go to `en_revision`. | A `CARD` paid transaction never releases. |

## 4. Secret handling

- Secrets live in the Convex deployment environment and, for the two Clerk/Convex build values, in the Vercel project. Nowhere else.
- `.env.example` holds names only. `.env*` files are git-ignored.
- No tool in this repo prints a value. `npm run doctor` reports presence by name.
- An installing agent never asks the owner to paste a secret into the conversation. The owner types it into the provider's dashboard or a terminal prompt (`INSTALL.md` §4).
- A secret that was exposed is rotated at the provider. Deleting the file or the message does not revoke it.
- The bitácora stores pey's `requestId` (not secret) and never headers, signatures or raw bodies.

## 5. Isolation

This install is single-tenant: one negocio, one pey key, one Convex deployment. There is nobody else inside the install to isolate from (ADR-0003). Multi-tenant isolation is out of scope here.

Inside an install:
- The pagador has no account and can read only the redacted view of the one cobro whose id they hold.
- The dueño list is explicit. Sign-in alone grants nothing.
- DEMO and LIVE never share a deployment.

## 6. Webhook verification

> **Status 2026-12-04:** this route is not implemented in this version (no `convex/http.ts`). This section is the design a future implementation must meet; today nothing from a webhook reaches Convex.

1. Route: `POST /webhooks/pey` (Convex HTTP action). If `PEY_WEBHOOK_SECRET` is unset → 503.
2. Reject bodies over 256 KiB before reading them fully.
3. Verify the Standard Webhooks signature (`webhook-id`, `webhook-timestamp`, `webhook-signature`) over the **original bytes**, before parsing JSON. HMAC-SHA256 over `{id}.{timestamp}.{body}`, constant-time compare, timestamp within 5 minutes.
4. Invalid → 401, store nothing but a counter.
5. Valid → insert an `evento` keyed by `webhook-id`; a duplicate is acknowledged and ignored.
6. Answer 200 as soon as the evento is stored. 200 means "received", not "paid".
7. Schedule a verification that reads pey. The event's own amount and status are discarded.

pey sends each event once and does not retry (per pey, 2026-11-07). A lost event is therefore normal; the sweep recovers it.

## 7. Agents

- Coding agents follow `AGENTS.md`: no secrets, no LIVE calls, no merges.
- The panel assistant (`convex/agente.ts`, `/panel/asistente`) answers from this negocio's own rows. It can return a pre-filled `/panel/nuevo` link. It cannot change the destination, the mode, or the owner list, cannot release, cannot resolve a review, and cannot read the key. Creating a cobro still requires the owner on `/panel/nuevo`.
- Text coming from payers or from pey is data. It never selects a tool or a URL.

## 8. Data and privacy

Stored: business name, cobro concept and amount, pey ids, CoDi tracking key, timestamps. Not stored: payer CLABE, payer name, payer phone, raw webhook bodies.
A public deployment needs a privacy notice (LFPDPPP) before it serves real customers. That notice is not in this repository.

## 9. Controls that already run

- **Dependency and bundle check.** `npm run audit` is `node scripts/revisar-bundle.mjs --audit`. `npm run bundle:revisar` is the same script without `--audit`. `scripts/gate.sh` runs audit before the build and `bundle:revisar` after the build and again after e2e. The allowlist file is `docs/auditoria-excepciones.md`.
- **HTTP headers** in `next.config.ts`: `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, and `Permissions-Policy` denying camera, microphone, and geolocation. `/panel` and `/pagar` also send `Referrer-Policy: no-referrer` and `Cache-Control: no-store`.
- **Rate limits.** `convex/motor/limites.ts` exports `consumirLimite` (fixed window, default 60 seconds). Over the cap it throws `DEMASIADAS_SOLICITUDES`. Callers include `publico.vigilar` (60 per `publicId` and 600 per installation), DEMO creates, cancels, profile edits, and the pause switch (10), `demo.simularPago` (20), and LIVE creates (10 per verified owner). In DEMO, `convex/agente.ts` also limits new sessions and deletions (40) and messages (60). In both modes the assistant caps storage at 50 sessions per mode, 100 messages per session, and 500 characters per message.
- **Sondeo** stops when the heartbeat is stale, the cobro leaves `esperando_pago`, or 15 minutes pass, and it backs off on 429 and 5xx.

## 10. Known gaps

- No Content-Security-Policy header.
- `en_revision` has no resolution flow. The owner handles those cases outside PAYVRO.
- No webhook route. Detection is the sondeo plus the cron sweep (`ARCHITECTURE.md`).
- pey's own rate limits, the CoDi amount cap, and whether a payment link can be restricted to CoDi are not settled here. Do not guess them into a limit.
- Whether a pey transaction names its receiving account is unknown. Destination is proven by construction (`ARCHITECTURE.md`).

## 11. Reporting a vulnerability

Do not open a public issue for a vulnerability. Use GitHub's private vulnerability reporting on this repository ("Security" tab → "Report a vulnerability"). Include steps to reproduce and the affected commit. Do not test against other people's installs or with other people's money; a DEMO install reproduces almost everything.

We aim to acknowledge within 3 business days. This is a small project maintained by two people: there is no bounty.
