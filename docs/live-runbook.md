# Runbook LIVE: del despliegue al primer cobro de $0.01

Guía para quien opera su propia instalación de PAYVRO OS. Cubre dónde va cada variable, el despliegue, el cobro real de un centavo, cómo comprobarlo y cómo deshacerlo. Nada de esto se ha corrido contra pey real: **no hay todavía un cobro LIVE hecho**. Cada paso dice qué debería pasar; lo que pase de verdad es lo que se anota como evidencia.

Reglas que no se rompen: nunca pegues una llave, una CLABE ni un id de cuenta en un chat, un commit, una captura o un log. Este runbook usa solo **nombres** de variables. Cada cobro real exige tu OK explícito; el OK de uno no vale para el siguiente.

El alta del dueño está en [INSTALL.md](../INSTALL.md): Clerk y la plantilla JWT en §4.2 (`npm run configurar`), la publicación de funciones en §4.3 y el perfil con `instalacion:instalarLive` en §4.4. Aquí van las variables completas y lo que viene después.

## 1. Variables: cuáles lee LIVE y dónde van

Verificado contra el código (archivo:línea en el PR). Convex y el alojamiento de Next.js son entornos distintos: una variable puesta en uno no existe en el otro.

### Entorno de Convex (dashboard, Settings → Environment Variables, del deployment LIVE)

| Variable | ¿Obligatoria en LIVE? | Para qué | Dónde se lee |
|---|---|---|---|
| `PAYVRO_MODE` | Sí: `live` | Sin ella el modo es `demo`; un valor distinto de `demo`/`live` falla con `MODO_INVALIDO` | `convex/puertos.ts:10-15` |
| `CLERK_JWT_ISSUER_DOMAIN` | Sí | Emisor Clerk que Convex acepta. Sin ella la lista de proveedores queda vacía y nadie puede iniciar sesión (`INSTALL.md` dice que el push falla; el código no lo hace) | `convex/auth.config.ts:3-9` |
| `PAYVRO_OWNER_EMAILS` | Sí | Correos primarios verificados que pueden operar, separados por comas. Si falta nadie entra | `convex/puertos.ts:39-45` |
| `PEY_API_KEY` | Sí | Llave de pey, se envía como `Bearer` a `https://api.pey.mx`. **La pones tú** | `convex/puertos.ts:91-95,103-105`, `packages/engine/src/pey/cliente.ts:17,87` |
| `PEY_BANK_ACCOUNT_ID` | No (opcional) | **Id de pey** de tu cuenta bancaria registrada (ULID, no la CLABE). Si se omite, pey deposita en la cuenta CoDi ligada a la llave; si tiene formato inválido, se bloquean cobros con `CUENTA_NO_ACTIVA` | `convex/puertos.ts:92,107-116` |
| `PAYVRO_PUBLIC_URL` | Recomendada | Origen HTTPS sin diagonal final. Con ella, `successUrl` y `backUrl` apuntan a `{origen}/pagar/{publicId}`. Sin ella el marcador es `https://example.invalid/volver`: es un texto, no una ruta de este repositorio | `convex/puertos.ts` `urlsRetorno` |
| `PEY_WEBHOOK_SECRET` | No | Opcional: el diagnóstico lo muestra como `falta` y no es un error. Se lee y se reporta, pero **este checkout no tiene ruta de webhook** (ver §6). | `convex/puertos.ts:99`, `convex/diagnostico.ts:66` |

### Entorno de Next.js (Vercel → Project → Settings → Environment Variables)

| Variable | Para qué | Dónde se lee |
|---|---|---|
| `NEXT_PUBLIC_CONVEX_URL` | URL del Convex LIVE. `npx convex deploy --cmd 'npm run build'` la inyecta en el build | `app/providers.tsx:8`, `app/(dueno)/layout.tsx:13` |
| `NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY` | Clave publicable de la instancia Clerk de LIVE | `app/providers.tsx:21`, `proxy.ts:7` |
| `CLERK_SECRET_KEY` | Clave privada de Clerk. Nunca bajo un nombre `NEXT_PUBLIC_` | `proxy.ts:7`, `app/(dueno)/layout.tsx:24` |
| `CONVEX_DEPLOY_KEY` | Solo para que Vercel despliegue las funciones; la crea el dueño en el dashboard de Convex | [`INSTALL.md`](../INSTALL.md) §4.3 (no lo lee el código de la app) |

Sin las dos claves de Clerk el panel no abre en LIVE (`app/(dueno)/layout.tsx:24`, `proxy.ts:7`).

## 2. Antes de cualquier cobro: llave y cuenta

1. **Prueba de la llave, la corres tú.** Pon la llave en tu terminal sin que quede en el historial y reporta **solo el código HTTP**:

   ```bash
   read -rs PEY_API_KEY && export PEY_API_KEY
   curl -s -o /dev/null -w '%{http_code}\n' -H "Authorization: Bearer $PEY_API_KEY" https://api.pey.mx/transaction/api-key
   unset PEY_API_KEY
   ```

   `200` = pey acepta la llave (lectura de las transacciones de esa llave). Cualquier otro código = error: no sigas y avisa solo el número. El endpoint existe en el OpenAPI de pey del 2026-11-14 (`GET /transaction/api-key`, respuestas 200, 400 y 500, autenticación `Bearer`). No imprime la llave y no cobra nada.
2. Pon las variables de Convex del §1 en el dashboard, con la llave tú mismo.

La comprobación de la cuenta de pey (`doctor`) va en el §3, después del alta: antes no hay negocio LIVE y devolvería «no se pudo consultar» (`convex/motor/cuenta.ts:65-66`).

## 3. Despliegue

1. Alta del dueño según [INSTALL.md](../INSTALL.md) §4.2 a §4.4: deployment LIVE **nuevo y separado** del DEMO, en Production. No cambies de modo una instalación DEMO. La ruta corta de variables es `npm run configurar`.
2. Next.js en Vercel: importa el repo, pon las variables de §1 y usa como build command `npx convex deploy --cmd 'npm run build'` ([INSTALL.md](../INSTALL.md) §4.3; el repo no trae `vercel.json`). Un sitio DEMO y uno LIVE son proyectos distintos: no conviertas un despliegue DEMO en LIVE.
3. Define `PAYVRO_PUBLIC_URL` con el dominio final.
4. **Diagnóstico sin ver valores**, ya con el alta hecha: ejecuta `npm run doctor -- --prod` o `npx convex run --prod diagnostico:revisar` (sin `--prod`, `npm run doctor` corre contra el deployment que diga `CONVEX_DEPLOYMENT` en tu `.env.local`, que suele ser dev; nunca cargues variables LIVE en dev), o ejecuta la acción `diagnostico:revisar` desde **Functions** en el dashboard del deployment **Production** de LIVE. Debe dar `presente` en `PEY_API_KEY`, `CLERK_JWT_ISSUER_DOMAIN` y `PAYVRO_OWNER_EMAILS`. `PEY_BANK_ACCOUNT_ID` es opcional: si la omites, `cuenta en pey` debe reportar `cuenta CoDi ligada a la llave` (`CUENTA_DE_LA_LLAVE`); si la configuras, `cuenta en pey` debe estar en `ACTIVE`. `PEY_WEBHOOK_SECRET` y `PAYVRO_PUBLIC_URL` pueden decir `falta` sin que sea un error (`scripts/doctor.mjs`). Si dice `PENDING` o `PROCESSING`, pey aún no activó la cuenta (hasta 5 días hábiles según pey): quédate en DEMO. La cuenta se revisa al pedir el diagnóstico y cada 24 h (`convex/motor/cuenta.ts:59-70`, `convex/crons.ts:8`).
5. Abre el sitio **sin sesión**: `/panel` debe mandarte a `/entrar`. Entra con tu correo de la lista: el panel carga **sin** la etiqueta `DEMO`. Con otro correo debe negarte (`NO_AUTORIZADO`, `convex/puertos.ts:43-45`).
6. Merging no es desplegar: abre la URL y míralo.

Por verificar al desplegar: este runbook no probó si el deploy key de un deployment `dev` de Convex alcanza para `convex deploy` desde Vercel. Si falla, usa el deployment de producción del proyecto Convex de LIVE (también nuevo, vacío y separado del DEMO).

## 4. El cobro de $0.01, paso a paso

Solo con tu OK para **este** cobro.

1. Panel → **Nuevo cobro**. Concepto: `Prueba PAYVRO`. Monto: `0.01`. Pulsa **Crear cobro** (`app/(dueno)/panel/nuevo/page.tsx`). El mínimo es 1 centavo y el concepto admite 1 a 140 caracteres (`packages/engine/src/money.ts:1`, `convex/motor/cobros.ts:55-60`).
2. En LIVE solo se crean cobros **CoDi QR**; no hay cobro por link (`convex/motor/cobros.ts:92`, `:205`). El QR es de monto fijo y vence a las 24 horas (`convex/motor/cobros.ts:106`). Debería aparecer el estado **Esperando pago**.
3. Paga el QR con la app de **tu** banco, con CoDi, hacia tu propia cuenta registrada en pey. Pey recomienda probar en producción con $0.01 (descripción del OpenAPI de pey). No está medido que pey acepte ese monto en tu cuenta: si lo rechaza, la bitácora lo dirá (`intento.fallido` con el código HTTP de pey; el `requestId` de pey no se guarda en la bitácora: `convex/motor/intentos.ts:76-88`).
4. No toques nada. La página de pago hace sondeo mientras está abierta y un barrido corre cada minuto (`convex/crons.ts:7`). Debería pasar a **Pago verificado** y luego **Liberado**. Pasa solo si pey, leído con tu llave, devuelve una sola transacción `PAID` en `MXN`, método `CODI`, sin propina y con monto base exacto — y, cuando el cobro se creó con `PEY_BANK_ACCOUNT_ID`, confirma la transacción en el listado de esa cuenta (`convex/motor/verificar.ts:394-445`, `packages/engine/src/verificacion.ts:11-31`, ADR-0004); de lo contrario queda **En revisión** y no se libera.
5. Si pasan más de 2 minutos sin cambio, **no crees otro cobro**. Corre `npm run doctor -- --prod` (o `npx convex run --prod diagnostico:revisar`), abre la bitácora del cobro y anota la última entrada. Un resultado incierto se registra como `intento.incierto` y, a los 60 s, el sistema lo descarta (`intento.descartado`, motivo `incierto_60s`; `convex/motor/intentos.ts:107-133`). Descartado no quiere decir que pey no recibió la orden: antes de reintentar, revisa en el panel de pey si el cobro existe.

## 5. Cómo comprobarlo y qué guardar

La verdad es la lectura autenticada a pey que hace Convex (`leerTransaccion`, `listarTransaccionesQr`: `convex/motor/verificar.ts:366-388`), no lo que muestre el navegador ni un aviso externo.

La bitácora del cobro debe mostrar, en este orden: `cobro.creado`, `intento.reservado`, `pey.llamada`, `intento.creado`, `pago.verificado`, `cobro.liberado` (nombres emitidos en `convex/motor/`). Compáralo con el primer cobro real; lo que no coincida se anota, no se inventa.

Evidencia a guardar de la prueba:

- [ ] Captura del panel con el cobro en **Liberado**, sin etiqueta DEMO.
- [ ] Captura de la bitácora con las seis entradas y su hora.
- [ ] Una nota con fecha y hora, monto, resultado, y qué se vio distinto de lo esperado.
- [ ] Antes de compartir cualquier captura, tapa o recorta: nombre real, CLABE, id de cuenta de pey, correo y teléfono.

## 6. Lo que este checkout no tiene (para no prometerlo)

- **Webhook.** No hay `convex/http.ts` ni ruta `/webhooks/pey`. [INSTALL.md](../INSTALL.md) §5 y [ARCHITECTURE.md](../ARCHITECTURE.md) describen sondeo y barrido. No registres un webhook en pey.
- **Cobro por link en LIVE:** no existe (§4.2).
- **Pey real:** nunca se ha corrido contra una cuenta real en este repositorio. Lo no medido sigue siendo «pendiente».

## 7. Rollback

Orden, de menos a más drástico:

1. **Pausar cobros nuevos:** en **Ajustes** pulsa **Pausar cobros** (`negocio.pausarCobros`, `convex/negocio.ts`). Mientras está pausado no se crean ni se reintentan cobros (`COBROS_PAUSADOS`, `convex/motor/cobros.ts:95-97,208`); los cobros que ya existen se siguen verificando y los QR ya emitidos siguen siendo pagables.
2. **Dejar de cobrar del todo:** borra `PEY_API_KEY` en el dashboard de Convex. Sin ella no se pueden crear cobros ni leer a pey (`CUENTA_NO_ACTIVA`, `convex/puertos.ts:91-95`). Un QR que ya emitiste puede seguir pagándose en el banco y el dinero llega a tu cuenta, pero PAYVRO no podrá verificarlo hasta que restituyas la llave; no lo des por pagado a ojo.
3. **Revocar la llave en pey** y crear otra si hubo cualquier duda sobre exposición. Borrar el archivo no revoca nada.
4. **Cerrar el acceso al panel:** vacía `PAYVRO_OWNER_EMAILS` (nadie entra, `convex/puertos.ts:43`) y revoca la sesión del dueño en Clerk.
5. **Volver a DEMO:** no cambies el modo del deployment LIVE. Deja el sitio DEMO como está y el sitio LIVE apagado o sin llaves.
6. Anota qué se deshizo y por qué.
