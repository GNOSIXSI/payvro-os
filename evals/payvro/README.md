# Banco de evaluación PAYVRO v0: "pago verificado"

Mide `evaluar` (`packages/engine/src/verificacion.ts`): dado lo **esperado** (link o QR, payableId, intento, monto en centavos, destino) y la **evidencia** (link + transacciones de Pey), ¿el veredicto es el correcto: `coincide`, `sin_pago` o `revisar` (con motivo)?

El error caro es la **falsa aceptación**: `coincide` cuando debía ser `revisar`, `sin_pago` o error. Ese conteo debe ser 0 y es lo primero que imprime el runner.

## Correr

```bash
node evals/payvro/correr.ts          # sale 1 mientras haya falsas aceptaciones (incl. pendientes)
node evals/payvro/correr.ts --aceptar-pendientes discrepancia-link-pending-con-paid,discrepancia-link-processing-con-paid   # lo que usa el test/gate
# Node >= 22.18 (type stripping), sin dependencias
npx vitest run tests/evals-payvro.test.ts   # también corre en `npm test` / `npm run gate`
```

Imprime: n de casos, falsas aceptaciones (n e ids), falsos rechazos, otros fallos, acierto por clase (coincide / revisar por motivo / sin_pago / error) y discrepancias marcadas. Primera línea: `FALSAS ACEPTACIONES: <total> (<n> confirmadas + <n> pendientes de decisión: ids)`. Sale con código 1 si el total > 0; `--aceptar-pendientes id,id` excusa solo esos ids exactos.

## Agregar un caso

Edita `banco-v0.json` según `banco-v0.schema.md`. Pon la etiqueta que **tú** crees correcta, no la que hoy devuelve el motor. Si el motor discrepa, marca `"discrepancia": true` con `nota`; no cambies el motor desde aquí.

## Límites

- Solo casos sintéticos escritos a mano (36 + 2 discrepancias; ver abajo); no hay datos reales ni formas de wire de Pey: mide la política, no el mapeo (`WP-OS-03`).
- Mide una función pura; no cubre persistencia, concurrencia ni reintentos.
- El puntaje es de cobertura de casos conocidos, no una garantía; un banco verde no demuestra ausencia de falsas aceptaciones fuera de él.
- Los casos con `discrepancia` no cuentan como fallos de clasificación y se listan aparte, **pero si el motor los acepta (`coincide`) cuentan como falsa aceptación pendiente**: una discrepancia no puede esconder una aceptación.

## Dos aceptaciones pendientes: pregunta para Ulises

`discrepancia-link-pending-con-paid` y `discrepancia-link-processing-con-paid`: el link figura `pending` / `processing` pero hay una transacción `PAID` válida. El motor devuelve `coincide` (manda la transacción PAID); la etiqueta del banco es `revisar` (un link no terminado contradice el pago).

**¿Manda la transacción PAID o un link pending/processing obliga a revisar?** Si manda la PAID: se corrige la etiqueta a `coincide` y se quita la discrepancia. Si obliga a revisar: se arregla el motor (fuera de esta tarea). Mientras no haya decisión, el test y el gate pasan con `--aceptar-pendientes` fijando exactamente esos 2 ids; cualquier otra discrepancia o falsa aceptación nueva pone el test en rojo.
