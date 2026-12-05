# Guion del video de demo (2 a 3 minutos)

Para que Ulises lo grabe en español. Las reglas del Hackatón piden un video de máximo 3 minutos con el flujo CoDi completo, desde que se genera el cobro hasta que el proyecto reacciona a su resultado. Apunta a 2:45 para no pasarte.

Reglas del guion:

- Lo que no se ha medido no se dice. Las escenas 2 y 3 tienen **huecos de evidencia** que se llenan solo con lo que de verdad pase al grabar.
- No digas que pey, Banxico o CoDi avalan el proyecto. No digas «certificado» ni «aliados».
- No digas que PAYVRO se conecta al backend de pey para que el cliente se registre con nosotros. PAYVRO OS es una instalación por negocio, con la llave de pey del propio negocio.
- Nunca muestres una llave, una CLABE ni un id de cuenta de pey en pantalla. Revisa cada captura antes de usarla.
- DEMO siempre se ve con su etiqueta `DEMO`. No la tapes.

## Escena 1 · DEMO: de cobro a «Liberado» (0:00 a 1:15)

| Tiempo | En pantalla | Voz | Texto en pantalla |
|---|---|---|---|
| 0:00 a 0:12 | Logo PAYVRO sobre fondo claro; luego una conversación de WhatsApp con «mándame tu comprobante» | «Cobrar por transferencia en México es pedir la CLABE, esperar un comprobante y abrir la banca para comparar. Una captura no es un pago.» | **Una captura no es un pago.** |
| 0:12 a 0:25 | Panel en `payvro-os.vercel.app`, etiqueta DEMO visible. Clic en **Nuevo cobro**, concepto «Pedido 14», monto $149.00 | «PAYVRO hace otra cosa. Creas el cobro y copias el link.» | Cobro creado · $149.00 |
| 0:25 a 0:40 | Se abre el link de pago: QR CoDi y estado **Esperando pago** | «Tu cliente ve el QR de CoDi. En DEMO es un QR de práctica y un simulador hace el papel de pey.» | DEMO: sin dinero real |
| 0:40 a 0:55 | Clic en **Simular pago**; la página dice «Verificando con pey…» y luego **Pago verificado** | «Antes de liberar nada, PAYVRO le pregunta directo a pey si el dinero llegó, por el monto y a la cuenta correctos.» | Pago verificado |
| 0:55 a 1:15 | Panel: el pedido en **Liberado**; se abre la bitácora con las entradas en orden | «Solo entonces se libera el pedido. Todo queda en una bitácora que puedes leer. Si el monto no cuadra, el cobro pasa a En revisión y no se libera solo.» | Liberado · Bitácora |

## Escena 2 · Cobro LIVE: hueco de evidencia (1:15 a 2:00)

**No grabar hasta que Ulises haga el cobro real de $0.01** con su OK y sus cuentas (ver `docs/live-runbook.md`, cuando se mezcle). Si no hay cobro LIVE verificado el día de grabar, **corta esta escena** y di en la escena 1 que LIVE sigue pendiente. No la rellenes con DEMO.

| Tiempo | En pantalla | Voz | Texto en pantalla |
|---|---|---|---|
| 1:15 a 1:30 | `[PENDIENTE: panel LIVE sin etiqueta DEMO; Nuevo cobro de $0.01 con concepto «Prueba PAYVRO»]` | «Ahora el mismo flujo con dinero real: un centavo, a mi propia cuenta.» | Cobro LIVE · $0.01 |
| 1:30 a 1:45 | `[PENDIENTE: el celular escaneando el QR CoDi y pagando desde la app del banco. Tapar cualquier dato de cuenta]` | «Pago desde la app de mi banco con CoDi.» | Pago con CoDi |
| 1:45 a 2:00 | `[PENDIENTE: panel pasa a Pago verificado y Liberado; bitácora con pey.llamada y pago.verificado]` | «PAYVRO consulta a pey con mi llave, ve que el monto y la cuenta coinciden, y libera.» | Verificado con una lectura autenticada a pey |

## Escena 3 · Un agente crea el cobro desde Claude Code (2:00 a 2:45)

Usa [`payvro-mcp`](https://github.com/GNOSIXSI/payvro-mcp). Grábala en **DEMO** salvo que ya exista una corrida LIVE medida (ver `docs/mcp-live.md`, cuando se mezcle). En DEMO el servidor responde `DEMO_ONLY`: dilo.

| Tiempo | En pantalla | Voz | Texto en pantalla |
|---|---|---|---|
| 2:00 a 2:12 | Terminal de Linux o WSL con Claude Code; `claude mcp add payvro …` ya hecho | «PAYVRO también tiene un servidor MCP, abierto con licencia MIT, para que un agente de código cree cobros.» | payvro-mcp · MIT |
| 2:12 a 2:30 | Se escribe: «Crea un cobro CoDi de $149.00 por "Curso de prueba" y revisa su estado». Claude pide confirmar monto y concepto; Ulises confirma | «El agente pide confirmación de monto y concepto a una persona, y el servidor tiene un tope de monto que el agente no puede cambiar.» | Tope de monto fijo |
| 2:30 a 2:45 | Respuesta de las dos herramientas: `DEMO_ONLY` `[o PENDIENTE: PAID si hubo corrida LIVE]` | «En DEMO la respuesta es una simulación y no toca a pey. Con la llave de pey de cada negocio, el servidor está pensado para hablar con pey; esa corrida todavía no la hemos medido.» `[Si ya hay corrida LIVE medida, sustituye por lo que se vio.]` | DEMO_ONLY: sin llamadas a pey |

## Cierre (2:45 a 2:55, si cabe)

Pantalla: logo, `github.com/GNOSIXSI/payvro-os`. Voz: «Sin comisión, y el dinero nunca pasa por nosotros. PAYVRO es un proyecto independiente, no afiliado a pey ni a Banxico.» Texto: **Cobra y libera, sin comprobantes.**

## Antes de grabar

- [ ] Abre `payvro-os.vercel.app` y confirma que sigue mostrando la etiqueta DEMO.
- [ ] Define antes de entregar si la Demo Pública será DEMO o LIVE: las reglas del Hackatón exigen integración real con pey, no solo simulación.
- [ ] Revisa cada toma: ninguna llave, CLABE, id de cuenta ni correo personal a la vista.
- [ ] Marca Nudo Geométrico, petróleo `#076B76`, logos de `public/brand/` sin modificar.
- [ ] Mide la duración final: máximo 3:00.
