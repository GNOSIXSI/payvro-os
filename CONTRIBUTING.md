# Contribuir a PAYVRO

Gracias por tu interés. Lee estas instrucciones y los invariantes del proyecto antes de abrir un cambio.

## Antes de proponer un cambio

1. Lee [ARCHITECTURE.md](ARCHITECTURE.md) y [SECURITY.md](SECURITY.md). Si el cambio depende de una decisión existente, revisa también `docs/adr/`. Las reglas para agentes están en [AGENTS.md](AGENTS.md).
2. Acepta el acuerdo individual de [CLA.md](CLA.md): marca la casilla de la plantilla de pull request para cada propuesta.
3. Abre una rama desde `main` y mantén el cambio enfocado. No mezcles cambios independientes en una misma propuesta.

## Preparar el entorno

Usa Node.js **24.x** y npm **10 o posterior**. En la raíz del repositorio:

```bash
npm ci
npm test
```

Antes de enviar una propuesta, ejecuta la compuerta completa:

```bash
npm run gate
```

Incluye en la descripción el resultado y cualquier comprobación que no pudiste ejecutar. Una prueba de comportamiento nuevo debe demostrar primero que falla sin el cambio y luego pasar con él. No debilites una prueba o una compuerta para ocultar un fallo.

## Reglas para los cambios

- Conserva los invariantes de pago: solo la verificación del backend contra pey puede confirmar un pago; no confíes en datos enviados por el navegador ni en avisos externos.
- Los montos internos son enteros en centavos. No añadas rutas que permitan al cliente decidir el estado o el destino de un pago.
- No agregues dependencias de ejecución, servicios, bases de datos o colas sin explicar el motivo y qué sustituyen.
- Usa los términos de dominio definidos en [ARCHITECTURE.md](ARCHITECTURE.md). La interfaz dirigida al dueño o al pagador se escribe en español de México, de forma clara y directa.
- No incluyas secretos, llaves, CLABEs, datos bancarios de pagadores, nombres reales, correos ni teléfonos en código, pruebas, ejemplos, capturas o commits. Usa exclusivamente datos sintéticos.
- No alteres la licencia de un archivo ni los recursos de marca sin autorización expresa del proyecto.

## Pull requests

Describe qué cambia, por qué, cómo lo comprobaste y qué falta. La plantilla solicita la aceptación del CLA y los comandos ejecutados. No marques una comprobación como aprobada si no la ejecutaste.

Para reportar una vulnerabilidad, no abras un issue público: usa el canal privado descrito en [SECURITY.md](SECURITY.md).
