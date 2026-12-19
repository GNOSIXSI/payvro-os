# Banco de evaluación PAYVRO v0: "pago verificado"

Mide `evaluar` (`packages/engine/src/verificacion.ts`): dado lo **esperado** (link o QR, payableId, intento, monto en centavos, destino) y la **evidencia** (link + transacciones de Pey), ¿el veredicto es el correcto: `coincide`, `sin_pago` o `revisar` (con motivo)?

El error caro es la **falsa aceptación**: `coincide` cuando debía ser `revisar`, `sin_pago` o error. Ese conteo debe ser 0 y es lo primero que imprime el runner.

## Correr

```bash
node evals/payvro/correr.ts          # Node >= 22.18 (type stripping), sin dependencias
npx vitest run tests/evals-payvro.test.ts   # también corre en `npm test` / `npm run gate`
```

Imprime: n de casos, falsas aceptaciones (n e ids), falsos rechazos, otros fallos, acierto por clase (coincide / revisar por motivo / sin_pago / error) y discrepancias marcadas. Sale con código 1 si hay falsas aceptaciones.

## Agregar un caso

Edita `banco-v0.json` según `banco-v0.schema.md`. Pon la etiqueta que **tú** crees correcta, no la que hoy devuelve el motor. Si el motor discrepa, marca `"discrepancia": true` con `nota`; no cambies el motor desde aquí.

## Límites

- Solo casos sintéticos escritos a mano (36 + 2 discrepancias); no hay datos reales ni formas de wire de Pey: mide la política, no el mapeo (`WP-OS-03`).
- Mide una función pura; no cubre persistencia, concurrencia ni reintentos.
- El puntaje es de cobertura de casos conocidos, no una garantía; un banco verde no demuestra ausencia de falsas aceptaciones fuera de él.
- Los casos con `discrepancia` quedan fuera de los conteos y se listan aparte: resuélvelos (arreglar motor o corregir etiqueta) antes de confiar en el puntaje.
