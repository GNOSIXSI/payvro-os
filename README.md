<p align="center">
  <img src="public/brand/payvro-logo-claro.svg" alt="PAYVRO" width="320">
</p>

# PAYVRO OS

**Cobra con CoDi y verifica el pago antes de liberar el pedido.**

PAYVRO OS permite que un negocio cree un cobro con QR CoDi, consulte el pago directamente con pey y libere el pedido solo cuando la verificación coincide. El dinero va de quien paga a la cuenta bancaria del negocio; PAYVRO no lo recibe ni lo mueve.

Es una instalación para un negocio. El dueño configura sus propias cuentas y, para LIVE, su propia llave de pey. No se incluye una llave compartida.

## Estado al 5 de diciembre de 2026

- **DEMO completa:** crear un cobro, simular el pago, verificarlo y verlo como **Liberado**, sin llamar a pey ni usar dinero real.
- **LIVE:** usa la llave de pey y la cuenta bancaria activa que configure el dueño. Requiere una instalación LIVE separada, Clerk y credenciales propias; no reutilices la instalación DEMO.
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

El smoke debe terminar con `OK` para cobro creado, intento creado, pago simulado, pago verificado, liberación, bitácora y cero llamadas a pey. Para configurar una instalación de negocio, sigue [INSTALL.md](INSTALL.md).

## Cómo funciona

1. El dueño crea un cobro con monto fijo.
2. El pagador escanea el QR CoDi desde la aplicación de su banco.
3. PAYVRO consulta a pey con la llave configurada para esa instalación y valida la evidencia.
4. Solo un pago que coincide llega a **Liberado**. Si algo no coincide, el cobro queda **En revisión**.

DEMO y LIVE comparten el motor de estados y verificación; DEMO usa un simulador y LIVE llama a pey. En ambos modos, la bitácora registra los cambios relevantes. La aplicación no trata una captura, una página de retorno ni un aviso como prueba de pago.

## Mapa del repositorio

| Ruta | Contenido |
|---|---|
| `app/`, `components/`, `lib/` | Interfaz del dueño y página pública del cobro. |
| `convex/` | Funciones de backend, almacenamiento y tareas periódicas. |
| `packages/engine/` | Estados, manejo de montos, verificación y adaptadores de pago. |
| `tests/`, `e2e/` | Pruebas unitarias, del backend y de interfaz. |
| `CONTEXT.md`, `ARCHITECTURE.md`, `SECURITY.md`, `INSTALL.md` | Contexto, arquitectura, seguridad e instalación (archivos en la raíz). |
| `docs/` | Decisiones, guías operativas y paquetes de trabajo. |
| `public/brand/` | Recursos de marca. |

## Instalar o contribuir

- Para una instalación de negocio, lee [INSTALL.md](INSTALL.md).
- Para proponer cambios, lee [CONTRIBUTING.md](CONTRIBUTING.md) y acepta el [CLA.md](CLA.md) en la plantilla de pull request.
- Para conocer los invariantes y el diseño, consulta [CONTEXT.md](CONTEXT.md), [ARCHITECTURE.md](ARCHITECTURE.md) y [SECURITY.md](SECURITY.md).

## Licencia

PAYVRO OS se distribuye bajo [FSL-1.1-ALv2](LICENSE). Las contribuciones requieren aceptar el acuerdo individual de [CLA.md](CLA.md). El nombre y los logos de PAYVRO se rigen además por [TRADEMARKS.md](TRADEMARKS.md).
