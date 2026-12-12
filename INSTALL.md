# INSTALL — instalar PAYVRO para un negocio

Guía para el dueño y la persona que le ayuda con la instalación. DEMO está completo. LIVE se configura con las cuentas y la llave de pey propias del negocio.

## 1. Reglas de instalación

1. **No compartas secretos.** No pegues llaves, claves privadas ni códigos de acceso en un chat. El dueño los introduce directamente en el panel del proveedor o en un gestor de secretos. No abras ni imprimas `.env.local` después de configurarlo.
2. **No uses ni escribas una CLABE.** Si configuras `PEY_BANK_ACCOUNT_ID`, es el identificador pey de la cuenta (ULID), no la CLABE. Ese id es opcional: sin él, pey deposita en la cuenta CoDi ligada a la llave.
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

### 4.1 Crear un proyecto LIVE separado

Usa una copia local separada de la que apunta a DEMO para no sobrescribir su configuración:

```bash
git clone https://github.com/GNOSIXSI/payvro-os.git payvro-live
cd payvro-live
npm ci
npx convex dev --once --configure new
```

En el CLI, elige un proyecto Convex nuevo para LIVE y comprueba su nombre en el dashboard. `npx convex dev --once` configura y publica en un deployment **de desarrollo** de ese proyecto; guarda esa selección en `.env.local`. No es el deployment de producción que usará Vercel. Mantén separados DEMO y LIVE, y no configures ni des por listo LIVE usando solo el deployment de desarrollo.

El orden de LIVE es: 4.1 proyecto separado, 4.2 variables, 4.3 publicar funciones, 4.4 perfil del negocio, 4.5 diagnóstico.

### 4.2 Configurar Clerk y las variables de Production

La ruta principal es el comando del dueño, en su terminal, desde el checkout LIVE:

```bash
npm run configurar
```

La guía corta está en [docs/configurar.md](docs/configurar.md). El comando pide `PEY_API_KEY` sin mostrarla, la valida con pey y enseña solo el código HTTP. Luego pide el id ULID de la cuenta (Enter lo omite), los correos de los dueños, `CLERK_JWT_ISSUER_DOMAIN` y, si aplica, `PAYVRO_PUBLIC_URL`. Antes de escribir, muestra el nombre del deployment Production y los nombres de las variables, y espera `si`. Los valores van por stdin a `npx convex env set --prod NOMBRE`. Escribe `PAYVRO_MODE=live`. Si omites el id, no escribe `PEY_BANK_ACCOUNT_ID`.

Antes de ese comando, en Clerk:

1. Crea una aplicación Clerk para esta instalación.
2. Crea la plantilla JWT llamada `convex`, con audiencia `convex` y los claims del correo primario verificado. Si no vienen en la plantilla, usa los shortcodes `{{user.primary_email_address}}` y `{{user.email_verified}}`. La verificación debe llegar como booleano, no como texto. No los sustituyas por metadatos que el usuario pueda editar.

También puedes fijar una variable a mano, sin poner el valor en el historial: `npx convex env set --prod NOMBRE_VARIABLE`. Confirma que el CLI apunta al proyecto LIVE. `--prod` elige la producción de ese proyecto. No pases secretos como argumentos.

En el entorno de Next.js configura `NEXT_PUBLIC_CONVEX_URL`, `NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY` y `CLERK_SECRET_KEY`. La clave privada no lleva el prefijo `NEXT_PUBLIC_`. El dueño las introduce en un gestor de secretos o en el entorno local y no las imprime. No uses `npx convex dev --once` para publicar las funciones de producción: eso es la sección 4.3.

### 4.3 Publicar las funciones y, si hace falta, alojar Next.js

Las funciones LIVE se publican en el deployment **Production** antes del alta del perfil (sección 4.4).

Para que los pagadores abran la página desde sus teléfonos, publica Next.js en un origen HTTPS. En el proyecto de Vercel configura `NEXT_PUBLIC_CONVEX_URL`, `NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY` y `CLERK_SECRET_KEY`, del proyecto LIVE. Configura `CONVEX_DEPLOY_KEY` con una clave de deploy de **producción**; no uses una clave de preview. `PAYVRO_PUBLIC_URL` va en el entorno Convex **Production**, no en Vercel.

El comando de build para Vercel es:

```bash
npx convex deploy --cmd 'npm run build'
```

Con `CONVEX_DEPLOY_KEY` de producción, ese comando despliega las funciones al deployment **Production** de la clave, no al deployment de desarrollo de 4.1. Comprueba el proyecto y el tipo de clave antes de desplegar. Si no alojas en Vercel, publica las funciones en Production de otra forma antes de la sección 4.4.

Confirma con el dueño el destino. Después, abre la aplicación y verifica que el panel pide autenticación, que un dueño autorizado entra y que no aparece la etiqueta DEMO.

### 4.4 Crear el perfil del negocio

Con las funciones ya publicadas en Production (sección 4.3), abre **Functions** de ese deployment y ejecuta `instalacion:instalarLive` con el perfil del negocio. No selecciones el deployment dev de 4.1. Ejemplo:

```json
{ "nombre": "Negocio de ejemplo", "giro": "social", "colorMarca": "#076B76" }
```

`nombre` acepta de 1 a 40 caracteres; `giro` puede ser `social`, `citas`, `cotizaciones`, `mostrador`, `membresias` o `tienda`; los colores permitidos son `#076B76`, `#EF006D`, `#FF7900` y `#142B3B`. La función crea el perfil una sola vez. No la ejecutes contra DEMO ni contra el deployment dev.

### 4.5 Comprobar configuración LIVE

Con el perfil creado, comprueba el deployment **Production**:

```bash
npm run doctor -- --prod
```

Equivale a `npx convex run --prod diagnostico:revisar`. También puedes ejecutar `diagnostico:revisar` desde **Functions**, en el deployment **Production**. El diagnóstico muestra nombres de variables y si están presentes; nunca imprime sus valores. En LIVE deben estar presentes `PEY_API_KEY`, `CLERK_JWT_ISSUER_DOMAIN` y `PAYVRO_OWNER_EMAILS`. `PEY_BANK_ACCOUNT_ID` puede faltar. Sin el id, la línea de la cuenta debe decir que se usa la cuenta CoDi ligada a la llave; con el id, el estado debe ser `ACTIVE`. Si no lo es, no crees cobros. El comando debe terminar con código 0.

`npm run doctor` sin `--prod` lee el deployment de `CONVEX_DEPLOYMENT` en `.env.local` (el dev de 4.1). No comprueba Production. **Nunca cargues variables LIVE en el deployment dev para que `npm run doctor` pase.**

El dueño selecciona el monto de cualquier prueba real y debe autorizarla explícitamente antes de crear el cobro. En esta versión, LIVE admite cobros CoDi QR. El dueño paga desde la aplicación bancaria de su negocio; PAYVRO verifica con pey y muestra **Liberado** solo cuando la evidencia coincide. Si el cobro queda **En revisión**, no lo fuerces ni crees otro cobro para sustituirlo: revisa la bitácora.

## 5. Detección de pagos y límites de esta versión

No hay una ruta de webhook implementada: no registres un webhook en pey ni configures `PEY_WEBHOOK_SECRET` para esta versión. Mientras el cobro está abierto, PAYVRO sondea pey; una tarea periódica recupera pagos que no se observaron durante el sondeo. La fuente de verdad es siempre una lectura autenticada a pey.

En una instalación local, el pagador no puede abrir una página alojada en `localhost` desde su propio teléfono. El dueño puede mostrar el QR CoDi en el panel. Para que los pagadores abran la página de PAYVRO desde sus dispositivos, publica la aplicación con un origen HTTPS accesible para ellos.

## 6. Solución de problemas

| Síntoma | Qué revisar |
|---|---|
| El panel muestra DEMO en la instalación LIVE | Comprueba el deployment seleccionado y `PAYVRO_MODE` en el entorno de Convex correcto. No cambies el deployment DEMO. |
| `NO_AUTORIZADO` al entrar | Verifica el correo primario en Clerk, su estado verificado, la plantilla JWT `convex` y `PAYVRO_OWNER_EMAILS`. |
| `CUENTA_NO_ACTIVA` al crear un cobro | Comprueba que `PEY_API_KEY` esté configurada; si configuraste `PEY_BANK_ACCOUNT_ID`, verifica también que pey marque esa cuenta como activa. Sin id, pey deposita en la cuenta CoDi ligada a la llave. |
| La aplicación no conecta con Convex | Comprueba `NEXT_PUBLIC_CONVEX_URL`, `CONVEX_DEPLOYMENT` y que Next.js usa el mismo deployment que acabas de configurar. |
| El smoke DEMO falla | Confirma que el CLI apunta al deployment DEMO y que `PAYVRO_MODE` no sea `live`; no ejecutes el smoke contra LIVE. |

Para instalar solo dependencias y ejecutar las pruebas sin configurar proveedores, sigue también el inicio rápido de [README.md](README.md).
