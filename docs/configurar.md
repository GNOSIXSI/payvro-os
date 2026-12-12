# Configurar PAYVRO para LIVE

Antes de empezar, el repositorio debe estar vinculado al proyecto Convex correcto y el CLI debe poder resolver su deployment Production. Ejecuta el comando desde la raíz del repositorio, en la terminal del dueño del negocio:

```bash
npm run configurar
```

No compartas la llave de pey en un chat ni la pegues en un archivo. La solicitud de la llave no muestra lo que escribes. El comando la valida con pey y muestra únicamente el código HTTP. Si pey no responde con HTTP 200, el comando termina sin escribir en Convex.

Después pide, en orden:

1. El id ULID de la cuenta bancaria de pey, o Enter para omitirlo. Si se proporciona, la salida muestra solo `codiStatus`; si no es `ACTIVE`, el comando advierte y requiere escribir `si` para continuar.
2. Los correos de las personas dueñas, separados por coma.
3. `CLERK_JWT_ISSUER_DOMAIN`, como origen HTTPS.
4. `PAYVRO_PUBLIC_URL`, opcional, con HTTPS y sin diagonal final.

Antes de cambiar variables, el comando identifica el deployment Production del proyecto, muestra su nombre y las variables que escribirá. Escribe `si` para confirmar. Los valores se envían a `npx convex env set --prod NOMBRE` por stdin, nunca como argumentos del proceso. La salida del CLI se captura y descarta para evitar que un valor aparezca en pantalla; ante un fallo solo se muestra un error genérico.

Si se omite el id de cuenta, `PEY_BANK_ACCOUNT_ID` no se escribe y pey deposita en la cuenta CoDi ligada a la llave. Si se omite `PAYVRO_PUBLIC_URL`, tampoco se escribe esa variable. El modo se configura como `PAYVRO_MODE=live`. Si falla una escritura, el comando se detiene; las variables de pasos anteriores podrían ya estar configuradas. Corrige el problema y vuelve a ejecutar el comando para completar la configuración.

## Simulación sin escribir en Convex

```bash
npm run configurar -- --dry-run
```

El dry run sigue validando la llave y, si se proporcionó, consulta la cuenta en pey. Muestra solo los nombres de variables y no llama al CLI de Convex ni escribe en el deployment.

## Después de configurar

Comprueba el diagnóstico de Production:

```bash
npm run doctor -- --prod
```

Equivale a `npx convex run --prod diagnostico:revisar`. `npm run doctor` sin `--prod` revisa el deployment de desarrollo de `.env.local`, no Production.
