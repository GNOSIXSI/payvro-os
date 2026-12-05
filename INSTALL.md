# INSTALL — instalar PAYVRO OS para un negocio

Guía para el dueño y la persona que le ayuda con la instalación. Está actualizada al 5 de diciembre de 2026. PAYVRO OS tiene un recorrido DEMO completo; LIVE se configura con las cuentas y la llave de pey propias del negocio.

## 1. Reglas de instalación

1. **No compartas secretos.** No pegues llaves, claves privadas ni códigos de acceso en un chat. El dueño los introduce directamente en el panel del proveedor o en un gestor de secretos. No abras ni imprimas `.env.local` después de configurarlo.
2. **No uses ni escribas una CLABE en el repositorio.** PAYVRO requiere el identificador de la cuenta bancaria de pey, no la CLABE.
3. Confirma con el dueño antes de crear cuentas o deployments, desplegar la aplicación o hacer cualquier cobro real. Cada cobro real requiere autorización explícita.
4. Empieza por DEMO. No configures LIVE hasta que la prueba DEMO pase.
5. Si una instrucción falla, informa el comando y el error sin secretos. No cambies código de producto para completar una instalación.

## 2. Requisitos y servicios

Comprueba las versiones antes de empezar:

```bash
node --version     # v24.x
npm --version      # 10 o posterior
git --version
```

Para DEMO local se necesita una cuenta de Convex y acceso a internet. Para LIVE se necesitan además una cuenta de pey con una llave API y una cuenta bancaria registrada y activa, una aplicación Clerk y el alojamiento que elija el dueño. No reutilices el deployment de DEMO para LIVE.

## 3. Clonar y probar DEMO

```bash
git clone https://github.com/GNOSIXSI/payvro-os.git
cd payvro-os
npm ci
npx convex dev --once
```

El CLI de Convex solicita autenticación, configura un deployment de desarrollo y escribe la configuración de Convex en `.env.local`. Una instalación nueva usa DEMO si `PAYVRO_MODE` no está definido. Si quieres fijarlo explícitamente:

```bash
npx convex env set PAYVRO_MODE demo
```

Inicia la aplicación:

```bash
npm run dev
```

Abre <http://localhost:3000>. Debe mostrarse la etiqueta **DEMO**. Completa el alta del negocio, crea un cobro y abre su página. Pulsa **Simular pago**; la página debe mostrar **Pago verificado** y el panel **Liberado**.

Con `npm run dev` todavía activo, ejecuta en otra terminal el smoke de backend:

```bash
npm run smoke:demo
```

Debe imprimir `OK` para: cobro creado, intento creado (simulador), pago simulado, pago verificado, liberado, bitácora con cinco o más entradas y cero llamadas a pey. Si falla, detente en DEMO y reporta el resultado.

## 4. Preparar LIVE

LIVE debe usar un deployment Convex nuevo, separado de DEMO. No cambies `PAYVRO_MODE` de un deployment que ya tenga datos DEMO. Mantén a la vista el nombre del deployment seleccionado y comprueba que coincida con el proyecto LIVE antes de publicar funciones o establecer variables.

### 4.1 Crear un deployment independiente

Usa una copia local separada de la que apunta a DEMO para no sobrescribir su configuración:

```bash
git clone https://github.com/GNOSIXSI/payvro-os.git payvro-live
cd payvro-live
npm ci
npx convex dev --once --configure new
```

En el CLI, elige un proyecto nuevo para LIVE. Comprueba en el dashboard de Convex que el deployment creado es el que vas a usar. El primer comando publica las funciones en ese deployment y guarda su configuración local en `.env.local`.

### 4.2 Configurar Clerk y Convex

1. Crea una aplicación Clerk para esta instalación y configura la integración con Convex.
2. Configura una plantilla de token JWT llamada `convex`, con audiencia `convex` y los claims del correo primario verificado que usa la autorización de PAYVRO.
3. En **Convex → Settings → Environment Variables** del deployment LIVE, establece `CLERK_JWT_ISSUER_DOMAIN` con el dominio emisor de esa aplicación Clerk y `PAYVRO_OWNER_EMAILS` con los correos primarios verificados que podrán operar el negocio, separados por comas. No guardes esos correos en el repositorio.
4. El dueño agrega en ese mismo entorno `PEY_API_KEY` (la llave API de su negocio) y `PEY_BANK_ACCOUNT_ID` (el identificador pey de su cuenta bancaria registrada y activa; no es una CLABE).
5. Establece `PAYVRO_MODE` en `live`. No guardes la llave de pey en `.env.local`, en una conversación ni en el código.
6. En la copia local LIVE, ejecuta `npx convex dev --once` para publicar de nuevo las funciones con la configuración LIVE. Comprueba otra vez en el dashboard el destino antes de continuar.

En el entorno local de Next.js configura `NEXT_PUBLIC_CONVEX_URL`, `NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY` y `CLERK_SECRET_KEY`. La clave privada no lleva el prefijo `NEXT_PUBLIC_`. El dueño introduce las claves directamente en un gestor de secretos o en el entorno local y no las imprime ni las lee de vuelta.

### 4.3 Crear el perfil del negocio

La instalación LIVE requiere un perfil inicial. En el dashboard del deployment LIVE, abre **Functions** y ejecuta `instalacion:instalarLive` con el perfil del negocio. Ejemplo:

```json
{ "nombre": "Negocio de ejemplo", "giro": "social", "colorMarca": "#076B76" }
```

`nombre` acepta de 1 a 40 caracteres; `giro` puede ser `social`, `citas`, `cotizaciones`, `mostrador`, `membresias` o `tienda`; los colores permitidos son `#076B76`, `#EF006D`, `#FF7900` y `#142B3B`. La función crea el perfil una sola vez. No la ejecutes contra DEMO.

### 4.4 Alojamiento público opcional

Para que los pagadores abran la página desde sus teléfonos, publica Next.js en un origen HTTPS accesible para ellos. En el proyecto LIVE de Vercel configura `NEXT_PUBLIC_CONVEX_URL`, `NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY`, `CLERK_SECRET_KEY` y `CONVEX_DEPLOY_KEY`, vinculados a los servicios LIVE correctos. En Convex establece `PAYVRO_PUBLIC_URL` con el origen HTTPS de la aplicación, sin diagonal final.

El comando de build documentado para Vercel es:

```bash
npx convex deploy --cmd 'npm run build'
```

Antes de desplegar, confirma con el dueño el destino y el proyecto. Después, abre la aplicación y verifica que el panel requiere autenticación, que un dueño autorizado puede entrar y que aparece el modo LIVE, sin etiqueta DEMO.

### 4.5 Comprobar configuración LIVE

Con el CLI apuntando al deployment LIVE correcto y el perfil creado, ejecuta:

```bash
npm run doctor
```

El diagnóstico muestra nombres de variables y si están presentes; nunca imprime sus valores. En LIVE deben estar presentes `PEY_API_KEY`, `PEY_BANK_ACCOUNT_ID`, `CLERK_JWT_ISSUER_DOMAIN` y `PAYVRO_OWNER_EMAILS`, y el estado de la cuenta debe ser `ACTIVE`. Si no lo es, no crees cobros y resuelve la configuración con el proveedor correspondiente.

El dueño selecciona el monto de cualquier prueba real y debe autorizarla explícitamente antes de crear el cobro. En esta versión, LIVE admite cobros CoDi QR. El dueño paga desde la aplicación bancaria de su negocio; PAYVRO verifica con pey y muestra **Liberado** solo cuando la evidencia coincide. Si el cobro queda **En revisión**, no lo fuerces ni crees otro cobro para sustituirlo: revisa la bitácora.

## 5. Detección de pagos y límites de esta versión

No hay una ruta de webhook implementada: no registres un webhook en pey ni configures `PEY_WEBHOOK_SECRET` para esta versión. Mientras el cobro está abierto, PAYVRO sondea pey; una tarea periódica recupera pagos que no se observaron durante el sondeo. La fuente de verdad es siempre una lectura autenticada a pey.

En una instalación local, el pagador no puede abrir una página alojada en `localhost` desde su propio teléfono. El dueño puede mostrar el QR CoDi en el panel. Para que los pagadores abran la página de PAYVRO desde sus dispositivos, publica la aplicación con un origen HTTPS accesible para ellos.

## 6. Solución de problemas

| Síntoma | Qué revisar |
|---|---|
| El panel muestra DEMO en la instalación LIVE | Comprueba el deployment seleccionado y `PAYVRO_MODE` en el entorno de Convex correcto. No cambies el deployment DEMO. |
| `NO_AUTORIZADO` al entrar | Verifica el correo primario en Clerk, su estado verificado, la plantilla JWT `convex` y `PAYVRO_OWNER_EMAILS`. |
| `CUENTA_NO_ACTIVA` al crear un cobro | Comprueba que `PEY_API_KEY` y `PEY_BANK_ACCOUNT_ID` estén configurados en LIVE y que pey marque la cuenta como activa. |
| La aplicación no conecta con Convex | Comprueba `NEXT_PUBLIC_CONVEX_URL`, `CONVEX_DEPLOYMENT` y que Next.js usa el mismo deployment que acabas de configurar. |
| El smoke DEMO falla | Confirma que el CLI apunta al deployment DEMO y que `PAYVRO_MODE` no sea `live`; no ejecutes el smoke contra LIVE. |

Para instalar solo dependencias y ejecutar las pruebas sin configurar proveedores, sigue también el inicio rápido de [README.md](README.md).
