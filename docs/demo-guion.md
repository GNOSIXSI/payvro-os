# Guion del video de demo (máximo 3:00, objetivo 2:40)

Video corto, claro y cinematográfico. Se arma con HyperFrames: planos de personas, pantallas del producto con movimiento de cámara suave y texto en pantalla. Ulises sale a cámara en varios ángulos. Voz en español de México, directa y sin adjetivos de relleno.

Arco en tres actos: **el problema**, **por qué es código disponible**, **lo que viene con la Nube**. El entregable del Hackatón es **payvro-os con un cobro LIVE, más payvro-mcp**. La Nube se muestra como lo que sigue y se dice que está en construcción.

Las reglas del Hackatón piden un video de máximo 3 minutos con el flujo CoDi completo, desde que se genera el cobro hasta que el proyecto reacciona a su resultado. El acto 2 lo cumple y debe llevar la evidencia real.

## Reglas del guion

- **Solo lo medido.** Los planos marcados `[PENDIENTE]` se graban cuando exista la evidencia real (el cobro LIVE de $0.01, ver `docs/live-runbook.md`). Si no existe el día de grabar, el acto 2 se acorta y se dice que LIVE sigue pendiente; no se rellena con DEMO sin decirlo.
- **Regla 16.4 del Hackatón:** ningún dato real de terceros. En pantalla no aparecen CLABE, números de teléfono, nombres reales, ids de cuenta ni correos. Pagos con CoDi en cámara: el teléfono de Ulises o de alguien que firme su autorización, con la pantalla del banco **recortada o difuminada**, nunca la cuenta real a la vista. En las tomas del cobro LIVE no se usa una pantalla ficticia: si no se puede mostrar sin datos reales, se muestra solo la confirmación de pago y el resultado en el panel.
- **Sin aval.** No decir ni sugerir que pey, Banxico o CoDi avalan, certifican o son aliados de PAYVRO.
- **Nunca decir** «nos conectamos a su backend» ni «el cliente solo crea cuenta con nosotros», ni como modelo actual ni como futuro. PAYVRO OS usa la llave de pey del propio negocio. De la Nube solo se dice que está en construcción y que su modelo con pey se está definiendo.
- **La Nube no se vende como disponible.** Va con la tarjeta «En construcción» visible durante todo el bloque de la Nube (2:25 a 2:35) y solo ahí: no debe cubrir la parte del MCP, que ya existe. Lo que se enseña de ella son bocetos de producto, no una demo funcional.
- **Sin promesas fiscales.** «Reportes para tu contador», no «deducibles garantizados». Qué cuenta como deducible lo decide el SAT y tu contador, y eso no se mide aquí.
- **Etiqueta `DEMO` siempre visible** en cualquier toma del modo DEMO. Logos de `public/brand/` sin modificar; petróleo `#076B76`.

## Acto 1 · El problema (0:00 a 0:30)

| Tiempo | Plano | Voz | Texto en pantalla |
|---|---|---|---|
| 0:00 a 0:06 | Plano cerrado, manos de una vendedora de un puesto pequeño; su teléfono vibra con un mensaje. Luz cálida, cámara a mano | — (sonido ambiente) | — |
| 0:06 a 0:15 | Insert del teléfono, conversación ficticia: «ya te transferí, te mando captura». Llega una imagen borrosa | «Cobrar por transferencia en México es pedir la CLABE, esperar una captura y abrir la banca para comparar.» | **Una captura no es un pago.** |
| 0:15 a 0:24 | Ulises de frente, plano medio, en su lugar de trabajo; pantalla de banca al fondo desenfocada | «Yo lo viví así: abrir la app, buscar el monto, dudar.» `[Ulises confirma que es cierto; si no, quitar la línea]` | — |
| 0:24 a 0:30 | Corte a negro; aparece el logo PAYVRO | «PAYVRO cobra y libera, sin comprobantes.» | **Cobra y libera, sin comprobantes.** |

## Acto 2 · Por qué es código disponible, y la prueba (0:30 a 1:55)

| Tiempo | Plano | Voz | Texto en pantalla |
|---|---|---|---|
| 0:30 a 0:45 | Ulises en ángulo lateral, escribiendo; pantalla con la terminal y el prompt «Lee INSTALL.md de github.com/GNOSIXSI/payvro-os e instálame PAYVRO.» | «PAYVRO es código disponible: lo puedes leer y operar tú. Puedes levantarlo con tu propio agente de código y tus propias llaves; hay una guía para el agente, y empieza por el modo DEMO.» | **Código disponible (fair-code) · FSL-1.1-ALv2** · `github.com/GNOSIXSI/payvro-os` |
| 0:45 a 0:55 | Salida de `npm run doctor` en la terminal (`presente` o `falta` por nombre, nunca valores). No se graba el panel de Convex: ahí los valores, como `PAYVRO_OWNER_EMAILS`, quedan a la vista. Cámara lenta | «Tu llave de pey la pones tú en tu panel. El agente nunca la ve, y PAYVRO nunca te pide tu CLABE.» | Tu llave, tu cuenta, tu dinero |
| 0:55 a 1:08 | Panel de PAYVRO LIVE, sin etiqueta DEMO. **Nuevo cobro**: «Prueba PAYVRO», $0.01. Aparece el QR CoDi y **Esperando pago** `[PENDIENTE: toma real del despliegue LIVE]` | «Creo un cobro. Un centavo, a mi propia cuenta.» | Cobro LIVE · $0.01 |
| 1:08 a 1:25 | Plano cenital: una persona sostiene el teléfono sobre el QR de la pantalla y paga desde la app de su banco. Segundo ángulo sobre el hombro, pantalla del banco recortada o difuminada (nunca ficticia en LIVE) `[PENDIENTE: toma real; regla 16.4]` | «Mi cliente paga con CoDi desde la app de su banco.» | Pago con CoDi |
| 1:25 a 1:45 | La página de pago pasa a **Pago verificado**; el panel, a **Liberado** `[PENDIENTE: toma real]`. Acercamiento a la bitácora con `pey.llamada` y `pago.verificado` | «PAYVRO le pregunta directo a pey, con mi llave, si el dinero llegó por el monto y a la cuenta correctos. Solo entonces libera el pedido. Si algo no cuadra, queda En revisión.» | **Verificado con una lectura autenticada a pey** |
| 1:45 a 1:55 | Ulises de frente, plano medio | «Sin comisión, y el dinero nunca pasa por nosotros. Va de tu cliente a tu cuenta.» | Sin comisión · El dinero no pasa por PAYVRO |

### Variante DEMO del acto 2 (si el cobro LIVE no está listo el día de grabar)

Sustituye 0:55 a 1:45. Etiqueta `DEMO` visible en todas las tomas. Es peor video, pero no miente.

| Tiempo | Plano | Voz | Texto en pantalla |
|---|---|---|---|
| 0:55 a 1:05 | Panel en `payvro-os.vercel.app`, etiqueta DEMO. **Nuevo cobro**: «Pedido 14», $149.00 | «Creo un cobro. Esto es el modo DEMO: un simulador hace el papel de pey.» | DEMO: sin dinero real |
| 1:05 a 1:15 | Link de pago abierto en un teléfono (de Ulises, sin datos): QR de práctica y **Esperando pago** | «Mi cliente abre el link y ve el QR.» | Esperando pago |
| 1:15 a 1:30 | Clic en **Simular pago**; «Verificando con pey…» y luego **Pago verificado** | «PAYVRO pregunta antes de liberar nada: monto y cuenta tienen que coincidir.» | Pago verificado |
| 1:30 a 1:45 | Panel: **Liberado**; se abre la bitácora con las entradas en orden | «Solo entonces libera el pedido. Todo queda en una bitácora. El cobro real con CoDi sigue pendiente.» | Liberado · LIVE: pendiente |

## Acto 3 · Los agentes y lo que sigue (1:55 a 2:40)

El MCP es parte del entregable (payvro-os + payvro-mcp) y se muestra primero y con más tiempo. La Nube va después, corta y como hoja de ruta.

| Tiempo | Plano | Voz | Texto en pantalla |
|---|---|---|---|
| 1:55 a 2:05 | Terminal en Linux o WSL con Claude Code; `claude mcp add payvro …` ya hecho. Ulises escribe: «Crea un cobro CoDi de $149.00 por "Curso de prueba" y revisa su estado» | «Un agente de código también puede crear cobros: este es el servidor MCP de PAYVRO, con licencia MIT.» | payvro-mcp · MIT |
| 2:05 a 2:15 | Claude pide confirmar monto y concepto; Ulises confirma. Acercamiento al tope de monto en la línea `claude mcp add` de DEMO (solo el nombre y valor de `PAYVRO_MAX_AMOUNT_CENTAVOS`; no se abre ningún script ni archivo de LIVE) | «Pide confirmación a una persona, y el servidor tiene un tope de monto que el agente no puede cambiar.» | Confirmación humana · Tope de monto fijo |
| 2:15 a 2:25 | Respuesta de las dos herramientas: `DEMO_ONLY` `[o PENDIENTE: PAID si ya hubo corrida LIVE medida]` | «En DEMO responde con una simulación y no toca a pey. Con la llave de cada negocio está pensado para hablar con pey; esa corrida todavía no la hemos medido.» | `DEMO_ONLY` · LIVE con MCP: pendiente |
| 2:25 a 2:35 | Ulises de tres cuartos, camina hacia la cámara; transición a bocetos de producto, un plano lento por idea: cuenta, seguimiento del dinero, reporte para tu contador | «Lo que sigue es PAYVRO Cloud, para quien no quiera instalar nada: cuenta, seguimiento de tus cobros y reportes para tu contador. Está en construcción y su modelo con pey se está definiendo.» | **PAYVRO Cloud · En construcción** (tarjeta fija) · Cuenta · Seguimiento · Reportes |
| 2:35 a 2:40 | Cierre: logo PAYVRO, `github.com/GNOSIXSI/payvro-os` | «PAYVRO. Cobra y libera, sin comprobantes.» | **Cobra y libera, sin comprobantes.** · Proyecto independiente, no afiliado a pey ni a Banxico |

## Notas de producción (HyperFrames)

- Un solo proyecto HyperFrames, 16:9, 1080p, 30 fps. Versión fijada y telemetría apagada; correr `npx hyperframes check` antes de renderizar. Sin funciones de pago sin OK de Ulises.
- Noto Sans Display para titulares, Noto Sans para el texto, wordmark SVG de `public/brand/`. Texto en pantalla corto, máximo dos líneas, mínimo 2 segundos visible.
- Pantallas del producto: capturas del despliegue real, con empuje lento o desplazamiento y sin recolorear. Los bocetos de la Nube llevan la tarjeta «En construcción».
- Personas: las tomas en que alguien paga con el teléfono se graban con Ulises o con alguien que firme su autorización; fondo y pantalla del banco sin datos reales.
- Audio: voz limpia, música baja en los actos 1 y 3, sin música bajo el cobro LIVE para que se oiga la voz. Subtítulos quemados en español, dentro de las zonas seguras.
- Duración: medir el render final. Máximo 3:00 por las reglas.

## Antes de grabar

- [ ] El cobro LIVE de $0.01 existe y se verificó (`docs/live-runbook.md`), o se decidió usar la variante DEMO del acto 2.
- [ ] Definir si la Demo Pública de la entrega será DEMO o LIVE: las reglas exigen integración real con pey.
- [ ] Ulises confirma cada frase en primera persona.
- [ ] Revisar cada toma: ninguna llave, CLABE, id de cuenta, teléfono ni correo a la vista.
- [ ] «PAYVRO Cloud» siempre con «En construcción»; sin cifras, clientes ni fechas de lanzamiento.
- [ ] Revisión legal pendiente, de Ulises, del modelo «crear cuenta en PAYVRO Cloud» frente a los términos de pey antes de enseñarlo en público.
