<p align="center">
  <a href="https://payvro-os.vercel.app">
    <img src="public/brand/payvro-readme-banner.svg" alt="PAYVRO. Cobra con QR CoDi y libera, sin comprobantes." width="880">
  </a>
</p>

<p align="center">
  <a href="https://github.com/GNOSIXSI/payvro-os/actions/workflows/gate.yml"><img src="https://github.com/GNOSIXSI/payvro-os/actions/workflows/gate.yml/badge.svg" alt="CI Gate"></a>
  <a href="LICENSE"><img src="https://img.shields.io/badge/licencia-FSL--1.1--ALv2-076B76" alt="Licencia FSL-1.1-ALv2"></a>
  <img src="https://img.shields.io/badge/node-24-339933" alt="Node 24">
  <a href="https://payvro-os.vercel.app"><img src="https://img.shields.io/badge/demo-en_vivo-076B76" alt="Demo en vivo"></a>
</p>

# PAYVRO

**Cobra con QR CoDi y libera, sin comprobantes.**

Un negocio crea un cobro, quien paga escanea el QR CoDi y el pedido se libera solo cuando pey confirma el pago. El dinero va de quien paga a la cuenta del negocio.

**Demo en vivo:** [https://payvro-os.vercel.app](https://payvro-os.vercel.app)

Es una instalación para un negocio. El dueño configura sus propias cuentas y, para LIVE, su propia llave de pey. No se incluye una llave compartida.

## Instala PAYVRO con tu agente IA en 1 prompt

Sirve en Claude Code, Codex, Antigravity (`agy`), Pi y Cursor. Copia el bloque y pégalo tal cual. El agente clona el repositorio, instala dependencias, corre `npm run gate`, prepara Convex y Clerk, y te deja a ti la llave de pey. No pegues `PEY_API_KEY` ni una CLABE en el chat.

```text
Instala PAYVRO para un solo negocio. Lee INSTALL.md y síguelo al pie de la letra. No cambies código de producto para terminar la instalación. Si un comando falla, detente y reporta el comando y el error, sin secretos.

Nunca pidas, leas, imprimas, registres ni guardes PEY_API_KEY, CLERK_SECRET_KEY, CONVEX_DEPLOY_KEY, una CLABE ni ningún valor secreto. Los nombres de variables sí; los valores no. No abras .env.local para mostrarlo. No pases secretos como argumentos.

1. Clonar e instalar.
   git clone https://github.com/GNOSIXSI/payvro-os.git
   cd payvro-os
   Comprueba Node.js 24.x y npm 10 o posterior.
   npm ci

2. Compuerta del checkout.
   npm run gate
   Corre typecheck, lint, pruebas, auditoría, la revisión del repositorio público, el build, el e2e en DEMO y el escaneo de secretos. Si falla, detente. No parches el producto para que pase.

3. DEMO primero, con Convex. Una instalación nueva queda en DEMO si PAYVRO_MODE no está definido. No reutilices este deployment para LIVE.
   npx convex dev --once
   El dueño inicia sesión en Convex en su navegador. El CLI escribe .env.local. No lo leas de vuelta.
   npm run dev
   Abre http://localhost:3000. Debe verse la etiqueta DEMO. Completa el alta, crea un cobro y pulsa Simular pago. La página del pagador debe mostrar Pago verificado y el panel Liberado.
   Con el servidor todavía en marcha, en otra terminal:
   npm run smoke:demo
   Debe imprimir OK en: cobro creado, intento creado (simulador), pago simulado, pago verificado, liberado, bitácora con 5+ entradas y cero llamadas a pey. Si falla, quédate en DEMO.

4. LIVE es otro proyecto Convex y otra aplicación Clerk. No cargues variables LIVE en el deployment de desarrollo.
   Sigue INSTALL.md, secciones 4.1 a 4.4: un segundo clon en el directorio payvro-live, npx convex dev --once --configure new, una plantilla JWT de Clerk llamada convex con audiencia convex, y las variables de Production solo en el proyecto LIVE.
   NEXT_PUBLIC_CONVEX_URL, NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY y CLERK_SECRET_KEY las escribe el dueño en el gestor de secretos o en el entorno local. Tú no las tecleas.

5. La llave no pasa por este chat. Pide al dueño que, en su propia terminal interactiva y desde el checkout LIVE, ejecute:
   npm run configurar
   El comando exige una terminal interactiva y no muestra PEY_API_KEY mientras se escribe. Valida la llave con pey y muestra solo el código HTTP. Luego pide el id opcional de la cuenta pey (ULID, no una CLABE), los correos dueños, CLERK_JWT_ISSUER_DOMAIN y, si aplica, PAYVRO_PUBLIC_URL. Antes de escribir, muestra el nombre del deployment Production y los nombres de las variables, y espera un «si». Los valores van por stdin a npx convex env set --prod NOMBRE, nunca como argumentos. Si se omite el id, no se escribe PEY_BANK_ACCOUNT_ID y pey deposita en la cuenta CoDi ligada a la llave.
   No ejecutes tú ese comando dentro de este chat. No pidas que peguen la llave aquí. La guía corta está en docs/configurar.md.

6. Cuando termine, comprueba Production sin imprimir valores:
   npm run doctor -- --prod
   Equivale a diagnostico:revisar en el deployment Production. Imprime nombres y si están presente o falta; nunca los valores. En LIVE deben estar presente PEY_API_KEY, CLERK_JWT_ISSUER_DOMAIN y PAYVRO_OWNER_EMAILS. PEY_BANK_ACCOUNT_ID puede faltar: es opcional. La línea de la cuenta debe ser ACTIVE o «cuenta CoDi ligada a la llave» si no hay id. El comando debe terminar con código 0. npm run doctor sin --prod lee el deployment de desarrollo indicado por CONVEX_DEPLOYMENT. Nunca cargues secretos LIVE ahí para que pase.

7. Verifica DEMO y LIVE por separado.
   DEMO: etiqueta DEMO, Simular pago termina en Liberado, smoke:demo en OK y cero llamadas a pey.
   LIVE: sin etiqueta DEMO, el panel pide sesión, un dueño autorizado entra y npm run doctor -- --prod termina con código 0.
   No crees un cobro real salvo que el dueño autorice ese cobro en concreto. Una autorización no cubre el siguiente.

Confirma cada paso antes de seguir. Detente en el primer fallo.
```

## Qué puedes probar

- **Demo en vivo:** [https://payvro-os.vercel.app](https://payvro-os.vercel.app). Crear un cobro, simular el pago y verlo como **Liberado**, sin llamar a pey ni usar dinero real.
- **LIVE:** usa la llave de pey del negocio. `PEY_BANK_ACCOUNT_ID` es opcional: si falta, pey deposita en la cuenta CoDi ligada a la llave. Requiere una instalación separada de la DEMO, Clerk y credenciales propias.
- La detección usa consultas autenticadas a pey. Este checkout no implementa una ruta de webhook.

## Probarlo en tu computadora

Requisitos: Node.js **24.x**, npm **10 o posterior**, Git y acceso a internet.

```bash
git clone https://github.com/GNOSIXSI/payvro-os.git
cd payvro-os
node --version
npm --version
npm ci
npm test
```

`npm test` corre las pruebas automatizadas sin necesitar cuentas de proveedor ni credenciales. Para revisar todas las compuertas antes de proponer cambios, consulta [CONTRIBUTING.md](CONTRIBUTING.md).

### Ejecutar DEMO local

Para abrir la aplicación también necesitas una cuenta de Convex. El CLI te pedirá iniciar sesión y configurar un deployment de desarrollo; eso genera `.env.local`, un archivo local que no se debe subir al repositorio.

```bash
npx convex dev --once
npm run dev
```

Abre <http://localhost:3000>. Una instalación nueva usa DEMO de forma predeterminada. Completa el alta del negocio, crea un cobro y usa **Simular pago**. Con `npm run dev` en marcha, también puedes comprobar el recorrido desde otra terminal:

```bash
npm run smoke:demo
```

El smoke debe terminar con `OK` para cobro creado, intento creado, pago simulado, pago verificado, liberación, bitácora y cero llamadas a pey. Para configurar una instalación de negocio, sigue [INSTALL.md](INSTALL.md) y [docs/configurar.md](docs/configurar.md).

## Cómo funciona

1. El dueño crea un cobro con monto fijo.
2. El pagador escanea el QR CoDi desde la aplicación de su banco.
3. PAYVRO consulta a pey con la llave configurada para esa instalación y valida la evidencia.
4. Solo un pago que coincide llega a **Liberado**. Si algo no coincide, el cobro queda **En revisión**.

DEMO y LIVE comparten el motor de estados y verificación; DEMO usa un simulador y LIVE llama a pey. En ambos modos, la bitácora registra los cambios relevantes. La aplicación no trata una captura, una página de retorno ni un aviso como prueba de pago.

## PAYVRO, Stripe / PayPal y capturas de WhatsApp

| | PAYVRO | Stripe / PayPal | Capturas de WhatsApp |
|---|---|---|---|
| Cobro en México | QR CoDi de monto fijo | Tarjeta o saldo de la pasarela | Transferencia y una captura |
| Comisión que calcula el producto | Ninguna | La pasarela descuenta la suya | Ninguna |
| Destino del dinero | La cuenta del negocio | La pasarela retiene y después deposita | La cuenta del negocio, sin comprobación automática |
| Prueba para liberar | Lectura autenticada a pey que coincide | El aviso de la pasarela | La imagen que alguien envía |
| Si algo no coincide | Queda **En revisión** y no se libera solo | Lo define la pasarela | Lo revisa una persona, a mano |
| Código | Código disponible, self-hosted, un negocio, [FSL-1.1-ALv2](LICENSE) | Servicio cerrado | No hay |

## Agente con llave propia

El panel incluye un asistente de solo lectura sobre los cobros de esta instalación. Puede preparar un borrador que abre `/panel/nuevo`; el dueño confirma ahí. No verifica un pago y no libera un pedido.

La llave del modelo la pone el dueño en su deployment (BYOK). Antes de enviar texto al proveedor configurado, PAYVRO aplica filtros para ocultar correos, CLABEs válidas, teléfonos, credenciales reconocidas y el nombre del negocio. Estos filtros no garantizan eliminar todos los datos personales. No introduzcas información sensible en el asistente. La URL del proveedor tiene que ser HTTPS y no puede ser un host local o privado. En DEMO hay límite de sesiones, borrados y mensajes; con la llave configurada también hay límite de llamadas al modelo. El detalle está en [SECURITY.md](SECURITY.md).

## Seguridad, en corto

- Un cobro llega a verificado solo en el servidor, después de un GET autenticado a pey. No hay ruta de webhook.
- Una captura, una página de regreso o un argumento del navegador no son prueba de pago.
- Si la evidencia no coincide, el estado es **En revisión**. No se libera solo.
- PAYVRO no calcula una comisión y no retiene el dinero. La llave, el id de cuenta y la CLABE no llegan al navegador.
- DEMO no llama a pey y la etiqueta DEMO permanece visible.
- Las páginas públicas envían `Strict-Transport-Security` y `Referrer-Policy: strict-origin-when-cross-origin`. `/panel` y `/pagar` usan `no-referrer` y `no-store`. `/panel`, `/pagar`, `/entrar` y `/bienvenida` envían `X-Robots-Tag: noindex, nofollow`.

Esto no es una auditoría externa ni una certificación. El modelo de amenazas está en [SECURITY.md](SECURITY.md).

## Mapa del repositorio

| Ruta | Contenido |
|---|---|
| `app/page.tsx` | Portada: JSON-LD en el servidor y la vista en `components/landing-home.tsx`. |
| `public/llms.txt`, `public/llms-full.txt` | Guías para modelos. `llms.txt` en la raíz es la misma guía corta. |
| `app/entrar/`, `app/(dueno)/bienvenida/` | Entrada con Clerk y alta del negocio. |
| `app/(dueno)/panel/` | Inicio, cobros, asistente, nuevo cobro y ajustes. |
| `app/pagar/[publicId]/` | Página pública del pagador. |
| `components/`, `lib/` | Interfaz y ayudas de presentación. |
| `convex/` | Funciones, esquema, motor de verificación y `convex/agente.ts`. |
| `packages/engine/` | Estados, montos, verificación y adaptadores de pago. |
| `tests/`, `e2e/` | Pruebas unitarias, del backend y de interfaz. |
| `ARCHITECTURE.md`, `SECURITY.md`, `INSTALL.md`, `AGENTS.md` | Arquitectura, seguridad, instalación y reglas para quien cambia el código. |
| `docs/adr/`, `docs/configurar.md` | Decisiones y la guía corta de `npm run configurar`. |
| `public/brand/` | Recursos de marca. |

## Instalar o contribuir

- Para instalar con tu agente en un solo prompt, usa la sección [Instala PAYVRO con tu agente IA en 1 prompt](#instala-payvro-con-tu-agente-ia-en-1-prompt).
- Para una instalación de negocio, lee [INSTALL.md](INSTALL.md) y [docs/configurar.md](docs/configurar.md).
- Para proponer cambios, lee [CONTRIBUTING.md](CONTRIBUTING.md) y acepta el [CLA.md](CLA.md) en la plantilla de pull request.
- Para conocer los invariantes y el diseño, consulta [ARCHITECTURE.md](ARCHITECTURE.md) y [SECURITY.md](SECURITY.md).

## Licencia

El código de [GNOSIXSI/payvro-os](https://github.com/GNOSIXSI/payvro-os) se distribuye bajo [FSL-1.1-ALv2](LICENSE). Las contribuciones requieren aceptar el acuerdo individual de [CLA.md](CLA.md). El nombre y los logos de PAYVRO se rigen además por [TRADEMARKS.md](TRADEMARKS.md).
