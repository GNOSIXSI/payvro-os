# AGENTS — rules for contributors and coding agents

This repository verifies real payments for one business per installation. Read [ARCHITECTURE.md](ARCHITECTURE.md) (words, invariants, modules) and [SECURITY.md](SECURITY.md) before changing code. If you are installing PAYVRO for a business owner, read [INSTALL.md](INSTALL.md) instead. Do not ask for, print, or store `PEY_API_KEY` or a CLABE. For LIVE, the owner runs `npm run configurar` in their own terminal.

## 1. Stack

Next.js (App Router, TypeScript strict) · Tailwind + shadcn/ui · Clerk · Convex · pey API · Vitest + convex-test · Playwright · Node 24 · npm.

Locked (ADR-0001). Do not add a database, a queue, a service, a state library, an ORM, or an AI SDK on the payment path. A new runtime dependency needs a line in the pull request saying why and what it replaces. The panel assistant in `convex/agente.ts` is read-only over this negocio; it does not verify or release.

## 2. Commands

These scripts exist in `package.json`. They are the way to check work.

| Command | Does |
|---|---|
| `npm ci` | Install exactly the lockfile. |
| `npm run dev` | Next.js and `convex dev` together. |
| `npm run typecheck` | `tsc --noEmit` for the app, the engine, and Convex. |
| `npm run lint` | ESLint, including the import boundaries in `ARCHITECTURE.md`. |
| `npm test` | Vitest: engine unit tests and convex-test. |
| `npm run audit` | `scripts/revisar-bundle.mjs --audit`. |
| `npm run publico` | `scripts/revisar-publico.mjs`. Fails on machine paths, session links, and commit trailers. |
| `npm run build` | `next build`. |
| `npm run bundle:revisar` | `scripts/revisar-bundle.mjs`. Reads `docs/auditoria-excepciones.md`. |
| `npm run e2e` | Playwright, DEMO mode, against a production build. |
| `npm run secrets` | gitleaks over the working tree and the git history. |
| `npm run gate` | The checks above, in the order of `scripts/gate.sh`, stopping at the first failure: typecheck, lint, test, audit, publico, build, bundle:revisar, e2e, bundle:revisar, secrets. |
| `npm run doctor` | Names of variables and whether each is `presente` or `falta`. Never values. Without `--prod` it reads the dev deployment named by `CONVEX_DEPLOYMENT`. |
| `npm run doctor -- --prod` | The same check against the Convex Production deployment. |
| `npm run configurar` | Interactive LIVE setup. The owner types the pey key. See `docs/configurar.md`. |
| `npm run smoke:demo` | DEMO only: creates a cobro, simulates the payment, waits for `liberado`. Refuses LIVE. Not part of `gate`. |

## 3. Done

A change is ready when all of these hold, and the pull request shows the evidence:

1. `npm run gate` exits 0 on the head. Paste the tail of the output.
2. Every new behaviour has a test that failed before the change. The pull request names the command and the failing assertion.
3. The adversarial case sits where the guard is weakest, the test calls the guard through its caller, and mutating the guarded line fails a test.
4. Do not weaken a test, a lint rule, or a gate to get green.

Do not push to `main`. Open a pull request. Do not merge, deploy, or create a real charge unless the owner explicitly authorizes that charge.

## 4. Never

Money and truth

- Never mark a cobro `pagado_verificado` or `liberado` from anything but `convex/motor/verificar.ts` → `aplicarEvidencia`.
- Never trust a webhook body, a return URL, a query string, or a client argument as proof of payment.
- Never add a public function that accepts a state, an amount paid, `verified: true`, a destination account, or a `negocioId`.
- Never call pey from a mutation, from the browser, or from Next.js server code. Only Convex actions call pey, through `PeyPuerto`.
- Never retry a pey POST whose outcome is unknown.
- Never create a QR with amount 0. Never use floats for money. Never compare a cobro against a transaction's total instead of its base.
- Never compute, store, or display a fee on a payment. Never make a limit depend on the number or amount of payments.
- Never write code that changes the destination account, or that exposes the pey key, the bank account id, or a CLABE to the browser.
- `PEY_BANK_ACCOUNT_ID` is optional. Omit it and pey deposits to the CoDi account tied to the key. An invalid id blocks cobros with `CUENTA_NO_ACTIVA`.
- Never update or delete a bitácora row.

Secrets and people

- Never print, log, echo, commit, or paste a secret value. Names and paths yes, values never.
- Never put a real CLABE, a real person's name, a phone number, or an email in code, a fixture, a test, a doc, a screenshot, or a commit message. Fixtures use `000000000000000000` and "Dulces Ana — Ejemplo".
- Never call `api.pey.mx` from a test. Tests use the simulator or recorded shapes.
- Never run a LIVE charge without the owner's explicit OK for that charge.

Repository hygiene

- No session links, no tool or model trailers, no `Co-Authored-By`, no "generated with" lines in commits or pull request bodies.
- No copy that suggests endorsement by pey, Banxico, or CoDi. No invented metrics, customers, or partnerships.
- Do not edit `docs/adr/` to change a decision. Write a new ADR that supersedes it.
- Do not edit `docs/auditoria-excepciones.md` unless the audit allowlist itself changes. `scripts/revisar-bundle.mjs` reads it.
- Do not redraw files in `public/brand/`.

## 5. Conventions

- Domain words in Spanish, as in `ARCHITECTURE.md`: `cobro`, `intento`, `pago`, `evento`, `bitacora`, `negocio`, `liberar`, state names in `snake_case`. Technical prose in English. UI copy in Spanish (Mexico): direct, no hype, no emojis.
- Money variables end in `Centavos`. A variable holding pesos ends in `Pesos` and exists only in `packages/engine/src/pey/`.
- Public ids: `neg_`, `cob_`, `int_`, `evt_`, `bit_`, `pag_`. A Convex `_id` never leaves the backend.
- Errors: `ConvexError({ codigo, mensaje })` with a code from `ARCHITECTURE.md`.
- Validate every public function's arguments with Convex validators.
- UI: a state always carries its text; amber never means paid; DEMO always shows the `DEMO` tag.

## 6. Where things are

| Path | What |
|---|---|
| `README.md` | Public overview in Spanish, including the one-prompt install. |
| `INSTALL.md` | Install flow: DEMO first, then LIVE. |
| `ARCHITECTURE.md` | Glossary, invariants, modules, data model, state machine. |
| `SECURITY.md` | Threat model and vulnerability reporting. |
| `docs/adr/` | Locked decisions. |
| `docs/configurar.md` | What `npm run configurar` asks and writes. |
| `docs/auditoria-excepciones.md` | Allowlist read by the bundle audit. Do not delete. |
| `app/`, `components/`, `lib/` | Next.js screens and UI helpers. |
| `convex/` | Backend. `motor/` verifies. `agente.ts` is the panel assistant. `diagnostico.ts` serves `doctor`. There is no `convex/http.ts`. |
| `packages/engine/` | Money, states, verification, pey client. No webhook module. |
| `tests/`, `e2e/` | Vitest and convex-test; Playwright in DEMO. |
| `scripts/` | `gate.sh`, `doctor.mjs`, `configurar.mjs`, `revisar-bundle.mjs`, `revisar-publico.mjs`, `smoke-demo.mjs`. |
| `public/brand/` | Brand SVGs. |
