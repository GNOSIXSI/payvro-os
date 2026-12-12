# ARCHITECTURE — PAYVRO

Status: implemented, December 2026. This file describes the code in this repository. When code and this file disagree, open a pull request that changes one of them on purpose.
Decisions and their reasons: `docs/adr/`.

## Domain language

Domain words stay in Spanish in identifiers, tables, states, and UI. Prose for contributors is English.

One business per installation. The owner creates a cobro, the payer pays with CoDi, PAYVRO asks pey whether the money arrived for the right amount, and only then releases the order.

### Glossary

| Term | Meaning | Not to be confused with |
|---|---|---|
| **negocio** | The business that charges. Owns the pey API key. One per installation. | A Clerk user. A negocio has people. |
| **dueño** | A person allowed to operate the negocio in the panel. | The pagador. |
| **pagador** | The person who pays. Has no account and never signs in. | A CRM record. Payers are not modeled. |
| **intención** | What the payer wants: an order, an appointment, a quote. | **intento**. |
| **cobro** | One amount the negocio wants to collect. Folio, concept, amount in centavos, and a state. | The pey QR or payment link. Those belong to an intento. |
| **intento** | One attempt to collect a cobro through one pey payable. At most one active intento. Its public id is the idempotency key toward pey. | **intención**. |
| **payable** | pey's object that can be paid: a payment link or a CoDi QR. | A transaction. |
| **transacción** | pey's record of money movement. Evidence, read with an authenticated GET. | **pago**. |
| **pago** | Our record that a pey transaction was read, evaluated, and bound to one cobro. One transacción binds to at most one pago, globally. | A notice that says "paid". |
| **evento** | A signal that something may have changed: a poll result, a sweep hit, or a simulator action. An evento never changes money state by itself. | A bitácora entry. |
| **verificación** | An authenticated GET to pey compared with what the cobro expects. The only path to `pagado_verificado`. | A signature on a notice. |
| **liberación** | The business effect of a verified pago. Happens once per cobro. | Moving money. PAYVRO never moves money. |
| **bitácora** | Append-only log of state changes and relevant pey calls, visible to the dueño. | Debug logs. |
| **en revisión** | pey shows money but something does not match. A person decides. Never released automatically. | An error screen. |
| **plantilla** | A business-type preset over the engine. Shipped preset: `pedido`. | A UI theme. |
| **folio** | Short human number of a cobro inside a negocio (`#128`). Not an id for URLs. | `publicId`. |
| **DEMO / LIVE** | Deployment mode. DEMO uses the simulator and never calls pey. LIVE calls pey. | A per-charge flag. Mode is per deployment. |
| **barrido** | Periodic sweep that re-reads pey. | **sondeo**, the short poll while someone is looking at one cobro. |

### Identifiers

Public ids are generated server-side from a CSPRNG and never derived from user input. A Convex `_id` never appears in a URL or in a log line meant for people.

| Prefix | Record | Notes |
|---|---|---|
| `neg_` | negocio | |
| `cob_` | cobro | Payer URL `/pagar/{cob_…}`. At least 128 bits of entropy. |
| `int_` | intento | Sent to pey as `clientReferenceId` and in `metadata.payvro_intento`. |
| `evt_` | evento | Internal id. |
| `bit_` | bitácora entry | Plus a per-negocio monotonic `seq`. |
| `pag_` | pago | Carries `peyTransactionId`. |

`claveIdempotencia`: 16–128 chars `[A-Za-z0-9_-]`, one per user intent, reused on retry. Scope: `(negocio, operación, clave)`.

### Invariants

Each of these has a test.

1. PAYVRO never holds, moves, or routes funds. Money goes from the pagador to the negocio's own account.
2. PAYVRO never computes a fee on a payment. No limit depends on the number or amount of payments.
3. Amounts inside the product are integer centavos (`montoCentavos`). Pesos with decimals exist only inside the pey adapter.
4. Never create a QR with amount 0. `montoCentavos >= 1`.
5. The destination account is deployment configuration. No UI, API, or mutation can change it. `PEY_BANK_ACCOUNT_ID` is optional. When it is omitted, pey deposits to the CoDi account tied to the key (`CUENTA_DE_LA_LLAVE`).
6. A cobro reaches `pagado_verificado` only on the server, after an authenticated GET to pey matches payable, amount, currency, method, and destination.
7. A return URL, a query string, a screenshot, or anything the browser sends is not evidence.
8. A mismatch goes to `en_revision`. Never to `liberado`.
9. One pey transaction binds to at most one cobro (`peyTransactionId` is unique).
10. Liberación happens at most once per cobro.
11. The cobro and its intento are written before pey is called. pey has no idempotency header, so the intento is ours.
12. A POST to pey whose outcome is unknown is never retried. The intento becomes `incierto`.
13. State transitions happen only in server mutations, through `packages/engine`. No public function accepts a state as input.
14. Every state change and every pey POST writes a bitácora entry in the same mutation. Entries are never updated or deleted.
15. No secret, API key, or payer bank data is written to the bitácora, a log, or the browser.
16. In DEMO, no code path can reach `api.pey.mx`. In LIVE, the simulator cannot settle a charge.
17. Real CLABEs, real names, and real contact data never enter the repo. Fixtures use `000000000000000000` and "Dulces Ana — Ejemplo".

### What people read

| Cobro state | Dueño sees | Pagador sees | Chip |
|---|---|---|---|
| `borrador` | Borrador | — | neutral |
| `esperando_pago` | Esperando pago | Esperando pago | amber `#FFF2C2` / text `#5A4300` |
| `pagado_verificado` | Pago verificado | Pago verificado | teal `#D6F2F0` / text `#04575F` |
| `liberado` | Liberado | Pago verificado | petróleo `#076B76` / white |
| `en_revision` | En revisión | Estamos revisando tu pago | orange `#FFE4CC` / text `#7A3500` |
| `expirado` | Expirado | Este cobro ya no está disponible | neutral |
| `cancelado` | Cancelado | Este cobro ya no está disponible | neutral |

A state always carries its text. Amber never means paid. DEMO always shows the tag `DEMO`.

### Out of this installation

Refunds, payouts, balances, card processing, invoicing, inventory, payer accounts, WhatsApp, multi-branch, and multi-tenant. A webhook route and a `/volver` HTTP action are not implemented.

pey facts the code relies on: amounts on the wire are decimal MXN; compare the cobro against the transaction **base**, never the total; a CoDi QR is created with `amount > 0`; only `CODI` releases automatically; omitting `bankAccountId` uses the account tied to the API key.

## 1. Locked stack

| Layer | Choice | Notes |
|---|---|---|
| App | Next.js, App Router, TypeScript strict | Hosted on Vercel, or `next dev` locally. UI only: no pey call and no secret ever lives here. |
| UI kit | Tailwind CSS + shadcn/ui (Radix) | Brand tokens in §9. |
| Identity | Clerk | LIVE only. The pagador never signs in. |
| Backend | Convex | Data, state machine, append-only bitácora, cron sweep, reactive queries. No HTTP action in this version. |
| Payments | pey API (`https://api.pey.mx`) | CoDi QR by default. A payment link is a fallback after the QR intento is no longer active. |
| Assistant | `convex/agente.ts` | Read-only tools over this negocio, plus a draft link to `/panel/nuevo`. It does not verify or release. |
| Tests | Vitest + convex-test, Playwright | |
| Runtime | Node 24, npm, exact versions pinned in `package.json` | Do not float them. |

Payment detection runs on the poll (`publico.vigilar` → `tickSondeo`, about every 2 s while the cobro is open) and the cron sweep (every minute). Both end in the same authenticated GET (ADR-0004). There is no `convex/http.ts`, no `/webhooks/pey`, and no `/volver` route.

Not in this version: Postgres, Rust, a queue, a second service, or any model on the payment path (ADR-0001).

## 2. Shape

```mermaid
flowchart LR
  subgraph Browser
    P[Pagador<br/>/pagar/cob_…]
    D[Dueño<br/>/panel]
  end
  subgraph Vercel or localhost
    N[Next.js app<br/>UI only]
  end
  C[Clerk<br/>LIVE identity]
  subgraph Convex deployment
    Q[Public functions<br/>auth + thin wrappers]
    M[convex/motor<br/>engine, Convex layer]
    E[packages/engine<br/>pure TypeScript]
    A[convex/agente.ts<br/>panel assistant]
    K[Crons<br/>barrido · expiración]
    S[(Tables<br/>cobros · intentos · pagos<br/>eventosPey · bitacora<br/>sesionesAgente · mensajesAgente)]
  end
  PEY[pey API]
  SIM[Simulator<br/>DEMO only]

  P --> N
  D --> N
  N <-->|reactive queries, mutations| Q
  D -.session.-> C
  C -.JWT.-> Q
  Q --> M --> E
  Q --> A
  M <--> S
  A --> S
  M -->|LIVE: create, GET| PEY
  M -->|DEMO| SIM
  K --> M
```

Four pieces, one truth: the payment is true when an authenticated GET to pey says so.

## 3. Repository layout and ownership

```
app/                         Next.js routes. UI only.
  page.tsx                   Landing: cobro flow and intro video (public/media/payvro-os-intro.mp4).
  entrar/                    Clerk sign-in.
  (dueno)/bienvenida/        First-run setup for the negocio.
  (dueno)/panel/             Owner panel.
    page.tsx                 Inicio: tiles, income chart, recent cobros.
    cobros/                  Directory. cobros/[publicId] is detail, QR, and bitácora.
    nuevo/                   Create a cobro.
    asistente/               Panel assistant UI.
    ajustes/                 Profile and pause switch.
  pagar/[publicId]/          Payer page. Public, no auth.
components/                  UI components (shadcn-based). No data fetching inside ui/.
  grafica-ingresos.tsx       Income chart on /panel.
lib/                         Client helpers: formatting, estado → label/chip, clipboard.
packages/engine/             PURE TypeScript.
  src/money.ts               centavos ↔ pesos, checked.
  src/ids.ts                 prefixed id generation and validation.
  src/estados.ts             transition tables for cobro and intento.
  src/verificacion.ts        pure policy: expected + evidence → verdict.
  src/pey/                   PeyPuerto, LIVE client, DEMO simulator, schemas.
convex/
  schema.ts                  tablasMotor plus sesionesAgente and mensajesAgente.
  motor/                     Convex layer of the engine.
    tablas.ts                table definitions exported for schema composition.
    cobros.ts intentos.ts    helpers that take (ctx, negocioId, …).
    verificar.ts             aplicarEvidencia + sondeo tick.
    liberar.ts bitacora.ts limites.ts
    barrido.ts
    peyPuerto.ts             builds the PeyPuerto (LIVE client or simulator).
    puertos.ts               interface PuertosMotor that the app must implement.
  puertos.ts                 Single-negocio implementation. Key from env. PEY_BANK_ACCOUNT_ID optional.
  cobros.ts panel.ts         public functions for the panel.
  publico.ts                 public functions for the payer page.
  agente.ts                  panel assistant. Caps in the file.
  demo.ts                    DEMO-only functions (simular pago).
  negocio.ts instalacion.ts  profile and LIVE bootstrap.
  diagnostico.ts crons.ts auth.config.ts
tests/                       Vitest and convex-test.
e2e/                         Playwright, DEMO.
public/brand/                Official brand SVGs. Do not redraw.
docs/                        adr/, configurar.md, auditoria-excepciones.md, live-runbook.md.
scripts/                     gate.sh, doctor.mjs, configurar.mjs, revisar-bundle.mjs, revisar-publico.mjs, smoke-demo.mjs.
```

Hard import rules (lint enforces them):
- `packages/engine/**` imports nothing from `convex/`, `app/`, `next`, `@clerk/*`, and reads neither `process.env` nor a global `fetch`. Everything external is injected.
- `convex/motor/**` imports from `packages/engine` and from `convex/puertos.ts` only through the `PuertosMotor` interface. It never reads Clerk identity and never takes `negocioId` from a public argument: the caller resolves it.
- `app/**` and `components/**` never import `packages/engine/src/pey/*` and never touch a `PEY_*` name.

`packages/engine/` and `convex/motor/` together are **the engine**. Anything that assumes a single negocio stays outside them (ADR-0008). `motor.manifest.json` is not in this repository yet.

## 4. Data model (Convex)

All engine tables carry `negocioId` and `modo`. This installation has exactly one `negocios` row (ADR-0003).
Times are epoch milliseconds. Money is integer centavos.

### negocios
| Field | Type | Notes |
|---|---|---|
| `publicId` | `neg_…` | |
| `nombre` | string ≤ 40 | Shown to the pagador. |
| `giro` | enum | `social`, `citas`, `cotizaciones`, `mostrador`, `membresias`, `tienda`. |
| `colorMarca` | enum of 4 brand colors | `#076B76`, `#EF006D`, `#FF7900`, `#142B3B`. |
| `modo` | `demo` \| `live` | Copied from `PAYVRO_MODE` at bootstrap; a mismatch with the env stops every money function. |
| `cobrosPausados` | boolean | Pause switch. While true, new cobros and retries throw `COBROS_PAUSADOS`. |
| `folioSiguiente`, `seqBitacora` | number | Counters, updated inside the mutation that uses them. |
| `ultimoTxVisto` | string? | Sweep cursor (pey transaction id). |

The destination account is **not** a field. `PEY_BANK_ACCOUNT_ID` in the deployment environment is optional (invariant 5). When it is set it must be a pey account id (ULID), not a CLABE, and that account must be `ACTIVE` before creating cobros. When it is omitted, pey deposits to the CoDi account tied to the key.

### cobros
| Field | Type | Notes |
|---|---|---|
| `publicId` | `cob_…` | Capability for the payer URL. |
| `folio` | number | Per negocio, starts at 1. |
| `plantilla` | `pedido` | More in M2. |
| `concepto` | string ≤ 140 | Untrusted text. Rendered as text, never as HTML, never fed to a tool. |
| `montoCentavos` | integer ≥ 1 | |
| `moneda` | `MXN` | |
| `estado` | cobro state | §5.1. |
| `motivoRevision` | enum? | Set with `en_revision`. |
| `alerta` | `pago_duplicado`? | A liberado cobro that later received a second payment. |
| `intentoActivoId` | id? | At most one. |
| `pagoId` | id? | The verified pago. |
| `expiraEn` | number | Default now + 24 h for `pedido`. Local expiry; pey does not expire links. |
| `claveIdempotencia` | string | Unique per `(negocioId, "cobros.crear")`. |
| `creadoPor` | actor | `{tipo: dueno\|agente\|sistema, id?}`. |
| `creadoEn`, `actualizadoEn`, `verificadoEn?`, `liberadoEn?` | number | |

Indexes: `by_publicId`, `by_negocio_estado`, `by_negocio_folio`, `by_negocio_clave`, `by_estado_expiraEn`.

### intentos
| Field | Type | Notes |
|---|---|---|
| `publicId` | `int_…` | Sent to pey as `clientReferenceId` / `metadata.payvro_intento`. |
| `cobroId` | id | |
| `tipo` | `link` \| `qr` | |
| `estado` | intento state | §5.2. |
| `montoCentavos` | integer | Snapshot of the cobro amount at reservation. |
| `peyPayableId` | string? | Link ULID or QR IDC. |
| `urlPago` | string? | Only `https://app.mipey.mx/payment-link/{id}` is accepted and stored. |
| `qrString` | string? | For `qr`. |
| `destino` | `cuenta_de_la_llave` \| `bank_account_id` | How the destination was fixed at creation (§6.3). |
| `vigiladoHasta` | number? | Sondeo heartbeat deadline. |
| `sondeoActivo` | boolean | True while a tick chain is scheduled. |
| `sondeos`, `ultimaVerificacionEn` | number | Counters instead of one log line per unchanged GET. |
| `claveIdempotencia`, `creadoEn` | | |

Indexes: `by_publicId`, `by_cobro`, `by_peyPayableId`, `by_negocio_estado`, `by_negocio_clave`.

### pagos
One row per pey transaction that PAYVRO evaluated.

| Field | Notes |
|---|---|
| `publicId` `pag_…`, `cobroId`, `intentoId` | |
| `peyTransactionId` | **Unique across the table.** The global claim (invariant 9). |
| `payableType`, `payableId`, `metodo` | As read from pey. |
| `baseCentavos`, `feeCentavos`, `tipCentavos`, `totalCentavos` | |
| `pagadoEn` | pey `datePaid` × 1000. |
| `claveRastreo` | `trackingKey` when present. No other payer bank data is stored. |
| `resultado` | `coincide` \| `monto_distinto` \| `destino_distinto` \| `metodo_no_permitido` \| `con_propina` \| `duplicado` \| `pago_tardio` \| `parcial`. |
| `verificadoEn` | |

Indexes: `by_peyTransactionId`, `by_cobro`.

### eventosPey
| Field | Notes |
|---|---|
| `publicId` `evt_…` | |
| `origen` | `webhook` \| `sondeo` \| `barrido` \| `simulador` \| `retorno`. |
| `webhookId` | Standard Webhooks `webhook-id`. Unique per negocio. Dedup key. |
| `tipo` | Event type string as received (allowlisted). |
| `peyPayableId?`, `peyTransactionId?` | Hints only. |
| `hashCuerpo` | SHA-256 of the raw body. The body itself is not stored. |
| `recibidoEn`, `procesadoEn?`, `resultado?` | |

Indexes: `by_negocio_webhookId`, `by_recibidoEn`.

### bitacora (append-only)
| Field | Notes |
|---|---|
| `publicId` `bit_…`, `seq` | `seq` monotonic per negocio. |
| `tipo` | See list below. |
| `cobroId?`, `intentoId?`, `eventoId?`, `pagoId?` | |
| `actor` | `{tipo: dueno\|sistema\|pey\|agente\|pagador\|simulador, id?}`. |
| `estadoAntes?`, `estadoDespues?` | For transitions. |
| `detalle` | Small validated object (enum reason, http status, pey `requestId`, counts). Never free text from pey, never a secret. |
| `en` | |

Types: `cobro.creado`, `intento.reservado`, `pey.llamada`, `intento.creado`, `intento.incierto`, `intento.fallido`, `intento.descartado`, `evento.recibido`, `pago.verificado`, `pago.no_coincide`, `pago.duplicado`, `cobro.en_revision`, `cobro.liberado`, `cobro.expirado`, `cobro.cancelado`, `negocio.actualizado`, `cobros.pausados`.

Only `convex/motor/bitacora.ts → registrar(ctx, …)` inserts. No function patches, replaces or deletes a row of this table; a test scans the source and a convex-test proves there is no exported function that can.

Logging volume rule: every pey **POST** is logged (`pey.llamada`). A pey **GET** is logged when its outcome differs from the last known one or when it fails; unchanged polls only bump `intento.sondeos`.

### DEMO tables
`simPayables`, `simTransacciones`: the simulator's world. Exist in every deployment, written only when `modo = demo`.

### Assistant tables
`sesionesAgente` and `mensajesAgente` live on the application schema, not in `convex/motor/tablas.ts`. A session belongs to one negocio and one mode. Caps: 50 sessions per mode, 100 messages per session, 500 characters per owner message. See `convex/agente.ts`.

## 5. State machines

The tables below are the specification. `packages/engine/src/estados.ts` encodes them as data; `transicionar(estado, evento)` returns the next state or throws `TRANSICION_INVALIDA`. No code sets `estado` without going through it.

### 5.1 Cobro

```mermaid
stateDiagram-v2
  [*] --> borrador: cobros.crear
  borrador --> esperando_pago: intento creado en pey
  borrador --> cancelado: dueño cancela
  esperando_pago --> pagado_verificado: evidencia coincide
  esperando_pago --> en_revision: evidencia no coincide
  esperando_pago --> expirado: expiraEn alcanzado
  esperando_pago --> cancelado: dueño cancela
  pagado_verificado --> liberado: liberación (una vez)
  expirado --> en_revision: pago tardío
  cancelado --> en_revision: pago tardío
  liberado --> [*]
  en_revision --> [*]: terminal in this version · no resolution flow
```

| From | Trigger | Guard | To | Bitácora |
|---|---|---|---|---|
| — | `cobros.crear` | amount ≥ 1 centavo, negocio not paused, idempotency key new | `borrador` | `cobro.creado` |
| `borrador` | intento → `creado` | | `esperando_pago` | `intento.creado` |
| `esperando_pago` | verdict `coincide` | pago inserted in the same mutation | `pagado_verificado` | `pago.verificado` |
| `pagado_verificado` | liberación | `liberadoEn` unset | `liberado` | `cobro.liberado` |
| `esperando_pago` | verdict `revisar` | | `en_revision` | `pago.no_coincide`, `cobro.en_revision` |
| `esperando_pago` | cron, `now ≥ expiraEn` | no paid evidence | `expirado` | `cobro.expirado` |
| `borrador`, `esperando_pago` | dueño cancels | | `cancelado` | `cobro.cancelado` |
| `expirado`, `cancelado` | paid transaction found | | `en_revision` (`pago_tardio`) | `pago.no_coincide`, `cobro.en_revision` |
| `liberado` | second distinct paid transaction on its order QR | | stays `liberado`, `alerta = pago_duplicado`; the extra payment is held in `en_revision` | `pago.duplicado` |

For the `pedido` template, `pagado_verificado → liberado` happens in the same mutation as the verification, as two bitácora entries. The two states stay separate because later templates release through a side effect (confirm an appointment, notify) that can fail and retry.

There is no transition out of `liberado`: a duplicate QR payment is reviewed separately and never reopens the released cobro. There is no transition into `pagado_verificado` or `liberado` from any public function.

### 5.2 Intento

```mermaid
stateDiagram-v2
  [*] --> reservado: mutation (before pey)
  reservado --> creado: pey answered 2xx
  reservado --> fallido: pey answered 4xx
  reservado --> incierto: timeout / 5xx / no answer
  incierto --> descartado: never retried
  creado --> pagado: evidencia coincide
  creado --> descartado: reemplazado o cobro terminal
```

- `reservado`: row exists, pey not called yet or call in flight. A second `reservado`/`creado` intento for the same cobro is refused.
- `fallido`: pey rejected the request (4xx). Safe: nothing was created. The cobro returns to `borrador` and can get a new intento.
- `incierto`: we do not know whether pey created the payable. **Never re-POST for this intento.** Since we never received its URL or QR string, no pagador can pay it; after 60 s it becomes `descartado` and the cobro may reserve a new intento. The sweep still catches the theoretical case (a paid transaction whose `clientReferenceId`/metadata names a `descartado` intento → `en_revision`).
- `descartado`: no longer offered. pey cannot cancel it, so a payment may still arrive: verification treats any paid transaction of any intento of the cobro as evidence for that cobro.

## 6. Engine

### 6.1 Money (`money.ts`)
- `aCentavos(pesos: number): number` — rejects non-finite, negative, and more than 2 decimals (`Math.abs(x*100 - Math.round(x*100)) > 1e-6` throws `MONTO_INVALIDO`); returns a safe integer.
- `aPesos(centavos: number): number` — integer in, `centavos / 100` out. Only `pey/cliente.ts` and `pey/simulador.ts` call it.
- `formatoMXN(centavos)` lives in `lib/` (UI), built on `Intl.NumberFormat("es-MX")`.
- Minimum 1 centavo. Maximum `MONTO_MAX_CENTAVOS` = 100,000,000 (the pey push ceiling of 1,000,000 MXN; the real CoDi cap is **[OPEN]** and lower).

### 6.2 PeyPuerto
The engine talks to pey only through this interface:

```ts
interface PeyPuerto {
  crearLink(e: { intentoPublicId; cobroPublicId; montoCentavos; successUrl; backUrl }): Promise<ResultadoCrear>
  crearQr(e: { intentoPublicId; cobroPublicId; montoCentavos; concepto; expiraSeg; numRef }): Promise<ResultadoCrear>
  leerLink(peyPayableId): Promise<EvidenciaLink>
  leerTransaccion(peyTransactionId): Promise<TransaccionPey>
  listarTransaccionesQr(peyPayableId, nextToken?): Promise<PaginaTransacciones>
  listarTransacciones(nextToken?): Promise<PaginaTransacciones>
  leerCuenta(): Promise<{ codiStatus }>
}
type ResultadoCrear =
  | { tipo: "creado"; peyPayableId; urlPago?; qrString?; requestId? }
  | { tipo: "rechazado"; httpStatus; errorType; requestId? }     // 4xx → fallido
  | { tipo: "incierto"; causa: "timeout" | "red" | "5xx" }        // → incierto
```

`cliente.ts` (LIVE): fixed host `https://api.pey.mx`, `redirect: "error"`, 10 s timeout, JSON only, response validated with a schema before use (unknown `status` values are never coerced to paid). It receives `{ apiKey, bankAccountId, fetch }` as arguments. It throws `MODO_INVALIDO` if constructed while the mode is not `live`. It never logs headers.
`simulador.ts` (DEMO): same interface over `simPayables`/`simTransacciones`. Returns the same shapes, including `amountBreakdown`.

Request rules:
- Link: `amount = aPesos(montoCentavos)`, `hasTip: false`, `clientReferenceId = int_…`, `metadata = { payvro_cobro, payvro_intento, payvro_modo }` (ids only, never customer data), `successUrl`/`backUrl` per §7.4.
- QR: `amount > 0` always, `expiration ≥ 360`, `generateImage: false` (the UI renders `qrString`), `bankAccountId` only when `PEY_BANK_ACCOUNT_ID` is set, `numRef` = last 7 digits of the folio, same metadata.

### 6.3 Verification policy (`verificacion.ts`, pure)

`evaluar(esperado, evidencia) → Veredicto`

`esperado`: `{ tipo, peyPayableId, intentoPublicId, montoCentavos, destino }`.
`evidencia`: what the GETs returned: the link (or QR listing) plus each referenced transaction read individually.

A transaction **counts** when all hold:
1. `status === "PAID"` and `currency === "MXN"`.
2. `payableType` matches the intento type (`PAYMENT_LINK` or `API_CODI_QR`) and `payableId === esperado.peyPayableId`.
3. `paymentMethod === "CODI"`.
4. `aCentavos(amount) === base + fee + tip` and `tip === 0`.
5. For a link: the link's `clientReferenceId === esperado.intentoPublicId`.

Verdicts:
- `sin_pago`: nothing paid yet (link `pending`/`processing`, or no transactions). No state change.
- `coincide`: exactly one counting transaction and `base === esperado.montoCentavos`.
- `revisar` with a reason: `monto_distinto`, `metodo_no_permitido`, `con_propina`, `parcial` (link `partial`), `duplicado` (more than one counting transaction), `destino_distinto`.

Destination. pey's transaction body does not name the receiving account (**[OPEN]**), so the destination is proven by construction and by listing:
- Link: pey routes it to the account linked to the API key, and only that key can read it. Evidence = the GET with our key returned it and `clientReferenceId` matches. `destino = cuenta_de_la_llave`.
- QR with `PEY_BANK_ACCOUNT_ID`: the intento records `destino = bank_account_id`. The sweep additionally requires the transaction to appear in `GET /transaction/bank-account/{id}`; if it is paid but absent there → `destino_distinto`. `leerCuenta()` must answer `codiStatus: ACTIVE` or new cobros are refused.
- QR without `PEY_BANK_ACCOUNT_ID`: `destino = cuenta_de_la_llave`. pey deposits to the CoDi account tied to the key. The account line in `diagnostico` is `CUENTA_DE_LA_LLAVE`.

### 6.4 Applying evidence (`convex/motor/verificar.ts`)

`aplicarEvidencia(ctx, { intentoId, evidencia, origen })` is one mutation and the only writer of `pagado_verificado`:

1. Load intento, cobro, negocio. Recompute `esperado` from stored rows (never from the caller).
2. `veredicto = evaluar(esperado, evidencia)`.
3. For each paid transaction: if `pagos.by_peyTransactionId` already has it → skip (idempotent replay). Otherwise insert a pago.
4. Transition per §5.1. `coincide` on `esperando_pago` → `pagado_verificado` → `liberado`.
5. Write bitácora entries. Same mutation, so state and log cannot diverge.

Running it twice with the same evidence changes nothing the second time. Running it concurrently is safe: Convex mutations are serializable transactions and the unique claim on `peyTransactionId` is checked inside.

Network calls never happen in a mutation. Pattern: mutation reserves → action calls pey → mutation applies.

### 6.5 PuertosMotor (the seam between engine and application)

`convex/motor/puertos.ts` declares it; `convex/puertos.ts` implements it for this single negocio (ADR-0008).

```ts
interface PuertosMotor {
  // Who is calling and for which negocio. Throws NO_AUTORIZADO. Never reads a client-supplied negocioId.
  resolverNegocio(ctx): Promise<{ negocioId; actor }>
  // Actions only. Returns the credential in memory; it is never stored in a variable that outlives the call.
  credencialPey(ctx, negocioId): Promise<{ apiKey; bankAccountId?; webhookSecret? }>
  // HTTPS return URLs for pey (see §7.4).
  urlsRetorno(cobroPublicId): { successUrl; backUrl }
  modo(): "demo" | "live"
}
```

OS implementation: one negocio; identity checked against `PAYVRO_OWNER_EMAILS` in LIVE, open in DEMO; credential read from the Convex environment. Engine tests use a fake implementation with two negocios so that nothing in `convex/motor` can assume there is only one.

## 7. Flows

### 7.1 Create a charge (LIVE, native CoDi QR)

```mermaid
sequenceDiagram
  autonumber
  actor D as Dueño
  participant UI as Panel (Next.js)
  participant CX as Convex mutation
  participant AC as Convex action
  participant PEY as pey
  D->>UI: Nuevo cobro (concepto, monto)
  UI->>CX: cobros.crear(claveIdempotencia, concepto, montoCentavos)
  CX->>CX: insert cobro (borrador) + intento (reservado)<br/>bitácora: cobro.creado, intento.reservado
  CX-->>UI: cob_…, folio
  CX-)AC: schedule motor.intentos.crearEnPey(intentoId)
  AC->>PEY: POST /codi/qr (fixed amount, expiration = 86400 s)
  alt 2xx
    PEY-->>AC: {id, qrString, qrImage?}
    AC->>CX: registrarCreado → intento creado, cobro esperando_pago
  else 4xx
    AC->>CX: registrarFallido → intento fallido, cobro borrador
  else timeout / 5xx
    AC->>CX: registrarIncierto → intento incierto (never re-POST)
  end
  CX-->>UI: reactive update: QR CoDi listo
  D->>UI: Mostrar QR CoDi → /pagar/cob_…
```

Repeating `cobros.crear` with the same `claveIdempotencia` and the same input returns the same cobro; with different input it throws `CLAVE_REUTILIZADA`. The QR is the default. "Pagar con link" is a fallback after the QR intento is terminal or expired because pey cannot cancel an active QR; verification still watches the prior intento for late payment.

### 7.2 Pay and release (LIVE)

```mermaid
sequenceDiagram
  autonumber
  actor P as Pagador
  participant PG as /pagar/cob_…
  participant CX as Convex
  participant T as sondeo tick (action)
  participant PEY as pey
  P->>PG: abre el link
  PG->>CX: publico.cobro(publicId) (reactive)
  PG->>CX: publico.vigilar(publicId) every 10 s
  CX-)T: start tick chain if not running
  P->>PEY: escanea el QR con su app bancaria y paga con CoDi
  loop every 1.5–2 s while vigilado and esperando_pago
    T->>PEY: GET /transaction/codi/qr/{id}
    T->>PEY: GET /transaction/{id} (for each listed transaction)
    T->>CX: aplicarEvidencia(intentoId, evidencia, "sondeo")
  end
  CX->>CX: pago insert · cobro pagado_verificado → liberado<br/>bitácora: pago.verificado, cobro.liberado
  CX-->>PG: "Pago verificado"
  CX-->>PG: panel del dueño: "Liberado"
```

Sondeo rules: one tick chain per intento (`sondeoActivo`); it stops when the heartbeat is older than 30 s, the cobro leaves `esperando_pago`, or 15 minutes pass. On 429/5xx it backs off (2 s → 4 s → 8 s, cap 30 s). `publico.vigilar` is rate limited per `publicId`.

### 7.3 Sweep

There is no webhook route. A cron runs the sweep about every minute: it re-reads each active intento, walks `GET /transaction/api-key` until `ultimoTxVisto`, calls `aplicarEvidencia` with origin `barrido`, and expires cobros past `expiraEn`.

A paid transaction in the listing that names no known intento is logged once (`evento.recibido`, `resultado: sin_cobro`) and otherwise ignored: the negocio may use the same pey key elsewhere.

`PEY_WEBHOOK_SECRET` may be present in the environment. `diagnostico` reports it. Nothing in this checkout reads a webhook body.

### 7.4 Return URLs and local mode

`convex/puertos.ts` → `urlsRetorno` builds both `successUrl` and `backUrl`:

- with `PAYVRO_PUBLIC_URL` set → `${origin}/pagar/{publicId}` (trailing slash stripped);
- without it → the placeholder `https://example.invalid/volver`.

That placeholder is a string, not an HTTP route. There is no `/volver` action and no redirect page in this repository. A return URL is not evidence (ADR-0007 describes a return page that this version does not ship).

Local mode: Next.js on `localhost`, Convex cloud dev deployment. The payer page is not reachable from the pagador's phone, so the dueño shows the native CoDi QR. Truth comes from the sondeo while the panel is open and from the cron sweep always.

### 7.5 DEMO

```mermaid
sequenceDiagram
  autonumber
  actor J as Visitante
  participant UI as App (DEMO)
  participant CX as Convex
  participant SIM as Simulador (PeyPuerto)
  J->>UI: Nuevo cobro
  UI->>CX: cobros.crear(…)
  CX-)SIM: crearQr → simPayables
  J->>UI: "Simular pago  DEMO"
  UI->>CX: demo.simularPago(publicId, variante)
  CX->>SIM: marca simTransaccion PAID
  CX-)CX: verificarIntento → leerLink/leerTransaccion on SIM → aplicarEvidencia
  CX-->>UI: Pago verificado · Liberado
```

DEMO runs the same engine code as LIVE; only the `PeyPuerto` implementation differs. `demo.simularPago` variants: `exacto`, `monto_distinto`, `duplicado`, `tarjeta` — so every branch of the policy is visible without real money. `demo.*` functions throw `SOLO_DEMO` in LIVE. DEMO needs no Clerk keys and no pey keys; the panel is open, writes are rate limited, and a cron deletes DEMO rows older than 24 h.

## 8. Public function surface (contract for the UI)

Names below are the shipped surface.

| Function | Kind | Caller | Returns |
|---|---|---|---|
| `negocio.obtener()` | query | panel | `{nombre, giro, colorMarca, modo, cobrosPausados, cuentaLista, cuentaVigenciaHasta?}` |
| `negocio.actualizarPerfil({nombre, giro, colorMarca})` | mutation | dueño | `{ok}`. Cannot touch mode or destination. |
| `negocio.pausarCobros({pausados})` | mutation | dueño | `{ok}`. Sets the kill switch: while paused `cobros.crear` and `cobros.reintentar` throw `COBROS_PAUSADOS`; verification, expiry and cancel keep working. Writes `cobros.pausados` to the bitácora only when the value changes. DEMO: 10 calls/min. |
| `cobros.crear({claveIdempotencia, concepto, montoCentavos, tipo?})` | mutation | dueño | `{publicId, folio, estado}`. `tipo` defaults to `qr`. |
| `cobros.listar({estado?, paginationOpts})` | query | panel | page of `{publicId, folio, concepto, montoCentavos, estado, alerta?, creadoEn}` |
| `cobros.obtener({publicId})` | query | panel | cobro + intento activo (`urlPago`, `qrString`) + pago summary |
| `cobros.resumenDelDia()` | query | panel | `{verificadoHoyCentavos, porLiberar, enRevision}` (the three tiles of the approved panel) |
| `cobros.cancelar({publicId, claveIdempotencia})` | mutation | dueño | `{estado}` |
| `cobros.reintentar({publicId, claveIdempotencia})` | mutation | dueño | New intento when the previous one is `fallido`/`descartado`. |
| `panel.bitacora({cobroPublicId?, paginationOpts})` | query | panel | entries, newest first |
| `publico.cobro({publicId})` | query | payer page | `{negocio:{nombre,colorMarca}, folio, concepto, montoCentavos, estadoVisible, qrString?, urlPago?, modo}`. Nothing else. |
| `publico.vigilar({publicId})` | mutation | payer page, panel detail | `{ok}`. Heartbeat for the sondeo. |
| `demo.simularPago({publicId, variante})` | mutation | DEMO only | `{ok}` |
| `agente.listarSesiones()` | query | dueño | Sessions for this negocio and mode, newest first. Cap 50 per mode. |
| `agente.crearSesion()` / `agente.eliminarSesion({sesionId})` | mutation | dueño | Creates or deletes one session. DEMO rate limits apply. |
| `agente.listarMensajes({sesionId})` | query | dueño | Up to 200 messages. A session holds at most 100. |
| `agente.enviarMensaje({sesionId, texto})` | mutation | dueño | Grounded reply. Tools: `resumen_hoy`, `cobros_revision`, `estado_sistema`, `bitacora_reciente`, `guia`, and `borrador_cobro` (a `/panel/nuevo` link only). Text cap 500. Never verifies or releases. |

Authorization: every `negocio.*`, `cobros.*`, `panel.*` function starts with `puertos.resolverNegocio(ctx)`. In LIVE it requires a Clerk identity whose verified email is in `PAYVRO_OWNER_EMAILS`; anyone else gets `NO_AUTORIZADO`. In DEMO it returns the single demo negocio. `publico.*` takes only a `cob_…` id and returns a redacted view; an unknown id and a malformed id both return `null` (no oracle).

Errors are thrown as `ConvexError({ codigo, mensaje })` with a stable `codigo` (`NO_AUTORIZADO`, `MONTO_INVALIDO`, `CLAVE_REUTILIZADA`, `COBROS_PAUSADOS`, `CUENTA_NO_ACTIVA`, `TRANSICION_INVALIDA`, `SOLO_DEMO`, `NO_ENCONTRADO`, `DEMASIADAS_SOLICITUDES`) and a Spanish `mensaje` safe to show.

## 9. UI

Shipped screens:

| Route | Content |
|---|---|
| `/` | Landing: the cobro flow and the intro video at `public/media/payvro-os-intro.mp4`. |
| `/entrar` | Clerk sign-in. LIVE only requires it. |
| `/bienvenida` | First-run setup before the panel. |
| `/panel` | Tiles (Cobrado hoy, Por liberar, En revisión), the income chart (`components/grafica-ingresos.tsx`), and recent cobros. |
| `/panel/cobros` | Directory with search and filters. |
| `/panel/cobros/[publicId]` | Detail, estado, bitácora timeline, native CoDi QR. "Pagar con link" only after the QR intento is terminal or expired. |
| `/panel/nuevo` | Concepto + monto → creates the cobro, then the QR (fixed amount, 24-hour expiration). |
| `/panel/asistente` | Assistant sessions for this negocio and mode (`convex/agente.ts`). |
| `/panel/ajustes` | Nombre, giro, color, and the pause switch. Read-only: mode, and whether the pey account is ready. Never shows the key, the account id, or a CLABE. |
| `/pagar/[publicId]` | Payer page: business name, amount, concept, native CoDi QR, link fallback when available, estado chip, DEMO button "Simular pago" in DEMO. |

An order's QR is scanned from the payer's bank app and carries the fixed cobro amount. A payment link is a separately reserved fallback; it is not created while the QR intento remains active.

Tokens: ink `#142B3B`, warm white `#F5F3EC`, petróleo `#076B76`; knot accents `#00B8B2`, `#EF006D`, `#FFC400`, `#FF7900`; line `#D9D5C8`; muted text `#4A5E6B`. Fonts: Noto Sans Display (headings), Noto Sans (body). Chips: the table in "What people read" above. Motion ≤ 200 ms ease-out, none on high-frequency actions, respect `prefers-reduced-motion`. Touch targets ≥ 44 px. Focus ring 3 px petróleo. Copy is Spanish (Mexico), direct, no hype.

## 10. Configuration

Names only; see `.env.example` and `INSTALL.md`.

| Where | Names |
|---|---|
| Convex deployment env | `PAYVRO_MODE`, `PEY_API_KEY`, `PEY_BANK_ACCOUNT_ID` (optional), `PEY_WEBHOOK_SECRET` (optional, unused by any route), `CLERK_JWT_ISSUER_DOMAIN`, `PAYVRO_OWNER_EMAILS`, `PAYVRO_PUBLIC_URL` |
| Local Convex CLI | `CONVEX_DEPLOYMENT` in `.env.local`. Not a Vercel runtime variable. |
| Next.js / Vercel | `NEXT_PUBLIC_CONVEX_URL`, `NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY`, `CLERK_SECRET_KEY`, `CONVEX_DEPLOY_KEY` (build only) |

The mode has one source: `PAYVRO_MODE` in Convex. The UI learns it from `negocio.obtener()`. There is no `NEXT_PUBLIC_PAYVRO_MODE`, so the two sides cannot disagree. A deployment is DEMO or LIVE for its whole life; to go LIVE, create a new deployment (ADR-0009).

## 11. Testing strategy

| Level | Tool | What must exist |
|---|---|---|
| Pure engine | Vitest | `money`, `estados` (every legal and illegal transition), `verificacion` (each verdict, including base ≠ total with fee). There is no webhook module to test. |
| Convex layer | convex-test | Idempotent `cobros.crear`; record-before-call; `aplicarEvidencia` replay and concurrency (N parallel applies → one pago, one liberación); late payment → `en_revision`; no public function reaches `pagado_verificado`; bitácora is append-only; DEMO cannot call the LIVE client (injected fetch asserts zero calls). |
| Contract | Vitest | `cliente.ts` against recorded pey response shapes built from the OpenAPI examples. No real names, no real CLABEs. |
| E2E | Playwright | One happy path in DEMO: create cobro → open payer page → simular pago → "Pago verificado" on the payer page and "Liberado" in the panel. |

Every new test is seen failing first, and the PR says how. Put the adversarial case where the guard is weakest and exercise guards through their callers, not only as isolated functions.

## 12. What this version does not have

A webhook route, a `/volver` HTTP action, manual resolution of `en_revision`, a Content-Security-Policy header, push CoDi, other templates, WhatsApp, and notifications to the pagador. The panel assistant in `convex/agente.ts` is shipped; it does not verify a payment or release an order.
