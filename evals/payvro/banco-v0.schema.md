# Esquema de `banco-v0.json`

```jsonc
{ "version": 1, "casos": [ Caso, ... ] }
```

Caso:

| Campo | Tipo | Notas |
|---|---|---|
| `id` | string único | kebab-case con prefijo de la clase esperada |
| `descripcion` | string | una línea |
| `esperado` | `Esperado` | tal cual `packages/engine/src/verificacion.ts` (`tipo`, `peyPayableId`, `intentoPublicId`, `montoCentavos`, `destino`) |
| `evidencia` | `Evidencia` | `link?` (`EvidenciaLink`), `transacciones[]` (`TransaccionPey`), `destinoConfirmado?`; tipos en `packages/engine/src/pey/tipos.ts` |
| `etiqueta` | `{resultado, motivo?}` | `resultado` ∈ `coincide`, `sin_pago`, `revisar`, `error`. `revisar` lleva `motivo` ∈ `monto_distinto`, `destino_distinto`, `metodo_no_permitido`, `con_propina`, `duplicado`, `parcial`. `error` = `evaluar` lanza `RangeError` (monto inválido) |
| `discrepancia` | bool, opcional | la etiqueta es lo que creemos correcto y el motor discrepa; exige `nota`. Se reporta aparte y no cuenta en aciertos; si el motor la acepta (`coincide`) y la etiqueta no es `coincide`, cuenta como falsa aceptación pendiente |
| `nota` | string | por qué hay discrepancia |

Números no finitos: JSON no los tiene, se escriben como las cadenas `"NaN"`, `"Infinity"`, `"-Infinity"` y el runner las convierte.

Los casos son sintéticos, escritos a mano; ids y montos no corresponden a ninguna operación real.
