# MCP en LIVE: crear un cobro desde Claude Code

Guía para quien opera su propia cuenta de pey. Describe cómo correr [`payvro-mcp`](https://github.com/GNOSIXSI/payvro-mcp) en modo LIVE. **Todavía no se ha corrido contra pey real.** Lo que sigue sale de leer el código y el README de `payvro-mcp` (main `23dd220`), no de una corrida. Lo único medido es DEMO en Linux.

## Qué es y qué no es

- `payvro-mcp` en modo `DIRECT` habla **directo con pey** (`https://api.pey.mx`, compilado dentro del binario) usando **tu llave de pey**. No habla con el despliegue de PAYVRO OS.
- Por eso un cobro creado por el MCP **no aparece en el panel de PAYVRO OS** ni pasa por su motor de verificación. Su `get_charge_status` hace su propia lectura autenticada a pey. Son dos caminos independientes sobre la misma cuenta de pey.
- El modo `STORE` del MCP apunta a un backend de comercios que **no existe en este repositorio**; no lo uses para esto.
- Plataforma: Linux (o WSL). En Windows nativo el MCP no está soportado: fallan 2 tests, incluido uno de concurrencia del journal.

## 1. Compilar

Requiere Go 1.25 o más reciente.

```sh
git clone https://github.com/GNOSIXSI/payvro-mcp.git
cd payvro-mcp
go build -o bin/payvro-mcp ./cmd/payvro-mcp
```

## 2. El script envoltorio (la llave no va en la config del cliente)

Crea el script **fuera de cualquier repo**, por ejemplo `~/bin/payvro-mcp-live`, con permisos `chmod 700`. La llave se lee de tu gestor de secretos; no se escribe en el archivo ni en `claude mcp add`.

```sh
#!/bin/sh
set -eu
export PAYVRO_MCP_MODE=DIRECT
export PAYVRO_MODE=LIVE
export PAYVRO_MAX_AMOUNT_CENTAVOS=100          # tope: $1.00 MXN por cobro
export PEY_API_KEY_ID="<id de tu llave en pey>"
export PEY_API_KEY="$(<tu-gestor-de-secretos> read pey/api-key)"
export PEY_BANK_ACCOUNT_ID="<id de pey de tu cuenta, no la CLABE>"   # para QR
exec /ruta/absoluta/a/payvro-mcp/bin/payvro-mcp
```

Variables, verificadas en `internal/direct/direct.go:91-135` (y `PAYVRO_MCP_MODE` en `internal/tools/tools.go:135`):

| Variable | Obligatoria | Nota |
|---|---|---|
| `PAYVRO_MCP_MODE` | Sí | `DIRECT` |
| `PAYVRO_MODE` | Sí | Exactamente `DEMO` o `LIVE` |
| `PAYVRO_MAX_AMOUNT_CENTAVOS` | Sí | Entero positivo; sin él o inválido, las herramientas fallan |
| `PEY_API_KEY_ID` | Sí | También ata el journal local a tu cuenta |
| `PEY_API_KEY` | LIVE | Solo de entorno; el servidor la redacta de stdout y stderr |
| `PEY_BANK_ACCOUNT_ID` | Para QR | Id de pey, no CLABE |
| `PAYVRO_PUBLIC_ORIGIN` | Solo cobros por link | HTTPS |
| `PAYVRO_DIRECT_JOURNAL` | Opcional | Ruta del journal; un directorio escribible por otros hace fallar los cobros por seguridad |

Para la primera corrida, tope de **100 centavos ($1.00)**: es la guarda real, porque la confirmación humana del agente es conversacional y no frena una inyección de instrucciones.

## 3. Registrarlo en Claude Code

```sh
claude mcp add payvro -- /ruta/absoluta/a/payvro-mcp-live
```

Sin `--env` y sin llaves en la línea de comandos.

## 4. Antes de cobrar: prueba de la llave

Corre tú la prueba de lectura del §2 de [`live-runbook.md`](live-runbook.md) (`GET /transaction/api-key`) y confirma `200`. Es la única prueba de la llave que no crea un cobro.

## 5. Qué esperar (por leer el código; sin corrida real)

Pide al agente: *«Crea un cobro CoDi QR de $0.01 MXN para "Prueba PAYVRO" y revisa su estado.»*

1. El agente debe pedirte confirmar monto y concepto. Confirma tú, a mano.
2. `create_codi_charge` con `amountCentavos: 1`, `method: "qr"`. Debería devolver un cobro con `mode: "LIVE"`, `status` del proveedor (típico `PENDING`), `chargeId`, `qrPayload` y `currency: "MXN"`. El monto aparece en centavos.
3. Paga el QR desde la app de tu banco con CoDi.
4. `get_charge_status` con la **misma** `idempotencyKey`: `PAID` solo si montos, moneda e identidades de transacción coinciden exactamente; si algo no cuadra devuelve `NEEDS_REVIEW`. Los otros estados posibles: `PENDING`, `EXPIRED`, `UNCERTAIN`, y `DEMO_ONLY` (solo en DEMO).

Guardas que deberías poder ver fallar a propósito, **sin dinero**, en DEMO:

- Un monto mayor que el tope: la herramienta debe rechazarlo (`internal/direct/direct.go:160`).
- La misma `idempotencyKey` con otro monto o concepto: rechazada. Con los mismos datos: reutiliza el resultado local, no hace otro POST.
- Un concepto que parezca una llave o un número largo tipo CLABE: rechazado antes de enviar.

## 6. Si sale `UNCERTAIN`

El POST a pey tuvo un resultado desconocido. **No reintentes y no borres el journal.** Revisa el cobro en el panel de pey y, si existe y se pagó, anótalo a mano. El journal evita duplicados desde esta máquina; no es exactly-once en pey.

## 7. Evidencia

- [ ] Captura de la conversación en Claude Code con `chargeId` y estado (tapa `qrPayload`, ids de cuenta y cualquier dato personal).
- [ ] Captura del cobro `PAID`, con fecha, monto y resultado.
- [ ] Nota de qué se vio distinto de lo escrito aquí: este documento se corrige con eso.

## Pendiente de medir

LIVE contra pey real, el comportamiento con $0.01 en tu cuenta, el formato exacto de `qrPayload` en una respuesta real, y la matriz de clientes en LIVE (la matriz publicada es DEMO en Linux: Claude Code 2.1.326, Codex CLI 0.163.0, Cursor CLI 2026.11.13).
