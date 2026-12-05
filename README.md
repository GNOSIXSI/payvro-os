<p align="center">
  <img src="public/brand/payvro-logo-claro.svg" alt="PAYVRO" width="320">
</p>

# PAYVRO OS

**Cobra y libera, sin comprobantes.**

Hoy cobrar por transferencia en México es «pásame tu CLABE», «mándame tu comprobante», abrir la banca y comparar. Una captura de pantalla no es un pago.

PAYVRO hace esto: creas un cobro, tu cliente paga con CoDi desde la app de su banco, PAYVRO le pregunta directo a pey si el dinero llegó a tu cuenta por el monto correcto y, solo entonces, libera el pedido. Sin capturas y sin revisar tu banca.

- El dinero va directo de tu cliente a tu cuenta. PAYVRO no toca el dinero.
- Sin comisión. Ni por pago, ni porcentaje, nunca.
- Si algo no cuadra (otro monto, pago doble), el cobro pasa a **En revisión** y no se libera solo.
- Todo queda en una bitácora que tú puedes leer.

PAYVRO OS es código disponible (fair-code): una instalación para un negocio, con tus propias cuentas y tu propia llave de pey. La instala tu agente de código, también en tu computadora.

> **Estado:** en construcción, en público, durante el Hackatón México (14-nov a 12-dic de 2026).
> - **Hito 1, listo para DEMO (parcial, 15-nov):** pantallas, motor en modo DEMO con verificación y una sola liberación por cobro, conexión LIVE por QR CoDi verificada con una lectura a pey, y el camino feliz probado de punta a punta en DEMO. Falta para cerrarlo: un cobro real de $0.01 verificado y liberado.
> - **Sigue:** LIVE de punta a punta: Clerk, llaves de pey y un cobro real de $0.01. El endurecimiento del motor (PV-04) y el alta de dueño LIVE (PV-02) ya están en `main`. Aún no hay un cobro LIVE hecho.
> - El orden y los paquetes de trabajo están en [`PLAN.md`](PLAN.md). El diario de construcción está en [`docs/bitacora/`](docs/bitacora/).

## Para el jurado

**Qué es, en tres líneas.** Un negocio crea un cobro, su cliente paga con CoDi desde su banco y PAYVRO le pregunta directo a pey, con la llave del negocio, si el dinero llegó por el monto correcto. Solo entonces libera el pedido; si algo no cuadra, queda **En revisión**. El dinero va de tu cliente a tu cuenta y PAYVRO no cobra comisión.

**Cómo verlo.**

- Sin instalar nada: [payvro-os.vercel.app](https://payvro-os.vercel.app) corre en modo DEMO. Sigue los seis pasos de la sección siguiente.
- En tu computadora: necesitas Node 24 y una cuenta de Convex (el login abre el navegador). Los comandos están más abajo. No medimos el tiempo en una máquina limpia; cuenta con unos minutos.
- Desde un agente de código: [`payvro-mcp`](https://github.com/GNOSIXSI/payvro-mcp) (MIT) deja que un agente de código cree y consulte cobros CoDi con tu llave de pey. Probado en DEMO con Claude Code, Codex CLI y Cursor CLI en Linux; no se ha corrido contra pey real y en Windows no está soportado.

**Arquitectura en una imagen** (detalle en [`ARCHITECTURE.md`](ARCHITECTURE.md) y [ADR-0004](docs/adr/0004-get-es-la-verdad.md)):

```mermaid
flowchart LR
  C[Cliente paga con CoDi] --> P[pey]
  P -. "webhook: diseñado, aún no implementado" .-> V
  S[Barrido cada minuto] --> V
  Q[Sondeo mientras alguien mira el cobro] --> V
  V["Convex: GET autenticado a pey (la verdad)"] --> R{¿Monto, cuenta y método coinciden?}
  R -- sí --> L[Liberado, con bitácora]
  R -- no --> E[En revisión, nunca se libera solo]
```

El diseño trata al webhook como timbre: avisa que hay que preguntar y no prueba nada. **Esa ruta todavía no está implementada en este repositorio**; hoy la detección usa solo el sondeo y el barrido, que llegan al mismo GET.

**Qué está medido y qué falta.**

| | Estado |
|---|---|
| Camino completo en DEMO (cobro, pago simulado, verificación, liberación, bitácora) | Probado de punta a punta en CI (`npm run gate` incluye Playwright en DEMO) y con `npm run smoke:demo` |
| Endurecimiento del motor de verificación (PV-04) y alta de dueño LIVE (PV-02) | Mezclado en `main` con su gate en verde |
| Conexión LIVE por QR CoDi | Verificada con una lectura a pey; no con un cobro |
| **Cobro LIVE de $0.01 verificado y liberado** | **Pendiente.** Lo corre el fundador; no hay evidencia todavía |
| MCP contra pey real | Pendiente. Probado con stubs y en DEMO (Claude Code, Codex CLI y Cursor CLI en Linux) |
| Webhook de pey | Diseñado en `ARCHITECTURE.md`, no implementado: no hay ruta HTTP en `convex/` |
| MCP en Windows | No soportado: fallan 2 tests |
| PAYVRO Cloud | Hoja de ruta. No existe como producto |

## Pruébalo en un minuto (modo DEMO)

El modo DEMO no usa llaves ni dinero real: un simulador hace el papel de pey.

1. Abre la demo en vivo: [payvro-os.vercel.app](https://payvro-os.vercel.app)
2. Toca **Ir al panel**. La primera vez te pide el nombre de tu negocio en tres pasos; no hace falta crear cuenta.
3. Toca **Nuevo cobro**, escribe un concepto y un monto, y copia el link del cobro.
4. Abre ese link: es la página que vería tu cliente, con el QR CoDi (en DEMO es un QR de práctica).
5. Toca **Simular pago**.
6. La página cambia a **Pago verificado** y en el panel el pedido aparece como **Liberado**.

Para correr la DEMO en tu computadora:

```bash
git clone https://github.com/GNOSIXSI/payvro-os.git
cd payvro-os
npm ci
npx convex dev --once
npm run dev
```

Para comprobar que quedó bien, con la DEMO configurada:

```bash
npm run doctor       # revisa el entorno; imprime nombres de variables, nunca valores
npm run smoke:demo   # crea un cobro, simula el pago y espera «Liberado»
```

## Instálalo para tu negocio

Dile esto a tu agente de código (Claude Code, Cursor, Codex u otro):

```text
Lee INSTALL.md de github.com/GNOSIXSI/payvro-os e instálame PAYVRO.
```

El agente te guía: primero la DEMO, luego tus cuentas, y al final un cobro real de un centavo para comprobar que todo funciona. Tu llave de pey la pones tú en el panel de Convex; el agente nunca la ve. PAYVRO nunca te pide tu CLABE.

Necesitas una cuenta de pey con tu cuenta bancaria registrada y activa. pey indica que el registro tarda hasta 5 días hábiles; mientras tanto puedes usar la DEMO.

## Cómo funciona

Un solo motor, cuatro pasos:

| | Paso | Qué pasa |
|---|---|---|
| 1 | **Intención** | Un pedido, una cita o una cotización. |
| 2 | **Cobro CoDi** | PAYVRO crea un QR CoDi de monto fijo; el link de pago queda como alternativa. |
| 3 | **Pago verificado** | PAYVRO consulta a pey con tu llave y compara monto y cuenta. |
| 4 | **Liberación** | El pedido pasa a «Liberado» y queda en la bitácora. |

La verdad del pago es siempre una consulta autenticada a pey. En el diseño, el aviso que manda pey (webhook) solo sirve de timbre: nos dice que vayamos a preguntar; esa ruta aún no está implementada. Un barrido periódico rescata los avisos que se pierdan.

La primera plantilla es **Pedido que se libera**, pensada para quien vende por WhatsApp o Instagram. Siguen anticipo de cita, cotización que arranca y mostrador.

Hecho con Next.js, Clerk, Convex y la API de pey. El detalle está en [`ARCHITECTURE.md`](ARCHITECTURE.md) y las razones de cada decisión en [`docs/adr/`](docs/adr/).

## Estructura del repo

| Carpeta | Qué hay |
|---|---|
| `app/` | Páginas de Next.js: el panel del dueño y la página de pago `/pagar`. |
| `components/` | Componentes de las pantallas (tabla de cobros, QR CoDi, línea de tiempo). |
| `lib/` | Utilidades de la interfaz: formato, estados, modo DEMO/LIVE. |
| `convex/` | Backend: datos, cobros, motor de verificación y tareas periódicas. |
| `packages/engine/` | El motor compartido: dinero, estados y cliente de pey. |
| `tests/` y `e2e/` | Pruebas unitarias (Vitest) y de punta a punta (Playwright). |
| `scripts/` | `gate.sh`, `doctor.mjs` y `smoke-demo.mjs`. |
| `public/brand/` | Logos de PAYVRO. No se modifican. |
| `docs/` | `adr/` (decisiones), `wp/` (paquetes de trabajo), `bitacora/` (diario), `decisiones/` y `design/` (referencia de pantallas). |

## Cómo se construye

Cada paquete de trabajo vive en [`docs/wp/`](docs/wp/) y se entrega en una rama y un PR propios. Los agentes de código trabajan con las reglas de [`AGENTS.md`](AGENTS.md): una compuerta (`npm run gate`) que debe pasar, una prueba que se vio fallar primero y una revisión de otro proveedor. Nada se mezcla a `main` sin el visto bueno del fundador. Qué se decidió y qué falló, día por día, está en [`docs/bitacora/`](docs/bitacora/).

## Para agentes y para quien quiera contribuir

| Archivo | Para qué |
|---|---|
| [`INSTALL.md`](INSTALL.md) | Instalar PAYVRO para un negocio (lo lee el agente del dueño). |
| [`AGENTS.md`](AGENTS.md) | Reglas para trabajar en este repositorio. |
| [`CONTEXT.md`](CONTEXT.md) | El vocabulario y las reglas que no se rompen. |
| [`ARCHITECTURE.md`](ARCHITECTURE.md) | Módulos, datos, estados y flujos. |
| [`SECURITY.md`](SECURITY.md) | Modelo de amenazas y cómo reportar una vulnerabilidad. |
| [`PLAN.md`](PLAN.md) | Hitos y paquetes de trabajo. |

## PAYVRO OS y PAYVRO Cloud

El motor está disponible bajo FSL-1.1-ALv2. PAYVRO OS es para quien quiere instalarlo y operarlo por su cuenta, con su propia llave de pey. PAYVRO Cloud, un servicio hospedado por GNOSIX para quien prefiera no instalar nada, es **hoja de ruta**: todavía no existe como producto ni hay lista de espera. Cuando exista, usará el mismo motor.

## Licencia

Código disponible (fair-code) bajo la licencia [FSL-1.1-ALv2](LICENSE), con conversión a Apache-2.0 a los dos años. © 2026 GNOSIX.
El nombre PAYVRO y sus logos no forman parte de la licencia; ver [`TRADEMARKS.md`](TRADEMARKS.md).

## Créditos

- Los pagos CoDi se crean y se consultan con la [API pública de pey](https://docs.pey.mx). Gracias al equipo de pey por la API y por las cuentas de prueba del hackatón.
- Construido por el equipo GNOSIX (Ulises Arellano y Ricardo Rosenzweig) para el Hackatón México.

PAYVRO es un proyecto independiente. No está afiliado a pey, Banxico ni CoDi, ni cuenta con su aval. CoDi es una plataforma de Banco de México.
