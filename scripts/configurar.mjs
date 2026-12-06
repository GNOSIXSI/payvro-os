import { spawnSync } from "node:child_process";
import { randomBytes } from "node:crypto";
import { emitKeypressEvents } from "node:readline";
import { createInterface } from "node:readline/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const PEY_BASE = "https://api.pey.mx";
const ESTADOS_CUENTA = new Set(["ACTIVE", "PENDING", "PROCESSING", "ERROR"]);
const REGEX_ULID = /^[0-7][0-9A-HJKMNP-TV-Z]{25}$/;
const REGEX_CORREO = /^[A-Z0-9.!#$%&'*+/=?^_`{|}~-]+@[A-Z0-9](?:[A-Z0-9-]{0,61}[A-Z0-9])?(?:\.[A-Z0-9](?:[A-Z0-9-]{0,61}[A-Z0-9])?)+$/i;
const REGEX_DEPLOYMENT = /\(on prod deployment ([A-Za-z0-9][A-Za-z0-9_-]{0,127})\)/;
const REGEX_ANSI = /\u001b\[[0-?]*[ -/]*[@-~]/g;

class ConfiguracionError extends Error {
  constructor(mensaje) {
    super(mensaje);
    this.name = "ConfiguracionError";
  }
}

function fallo(mensaje) {
  throw new ConfiguracionError(mensaje);
}

function textoSeguro(valor, mensaje) {
  if (typeof valor !== "string" || valor.trim() === "" || /[\r\n\0]/.test(valor)) fallo(mensaje);
  return valor.trim();
}

function validarLlave(valor) {
  const llave = textoSeguro(valor, "La llave de pey es obligatoria.");
  if (!/^sk_live_[^\s]+$/.test(llave)) fallo("La llave debe tener el formato sk_live_….");
  return llave;
}

function validarIdCuenta(valor) {
  if (valor.trim() === "") return "";
  const id = valor.trim().toUpperCase();
  if (!REGEX_ULID.test(id)) fallo("El id de cuenta debe ser un ULID válido.");
  return id;
}

function validarCorreos(valor) {
  const crudo = textoSeguro(valor, "Escribe al menos un correo dueño válido.");
  const correos = crudo.split(",").map((correo) => correo.trim());
  if (correos.some((correo) => correo === "" || !REGEX_CORREO.test(correo))) {
    fallo("Revisa el formato de los correos; sepáralos con comas.");
  }
  return correos.join(",");
}

function parsearHttps(valor, { origenUnico, sinDiagonalFinal }) {
  const urlCruda = textoSeguro(valor, "La URL debe usar HTTPS.");
  if (/\s|\\/.test(urlCruda)) fallo("La URL debe usar HTTPS y tener un formato válido.");
  let url;
  try {
    url = new URL(urlCruda);
  } catch {
    fallo("La URL debe usar HTTPS y tener un formato válido.");
  }
  if (
    url.protocol !== "https:" ||
    !url.hostname ||
    url.username ||
    url.password ||
    url.search ||
    url.hash ||
    (origenUnico && url.pathname !== "/") ||
    (sinDiagonalFinal && urlCruda.endsWith("/"))
  ) {
    fallo(sinDiagonalFinal
      ? "PAYVRO_PUBLIC_URL debe ser HTTPS y no terminar en diagonal."
      : "CLERK_JWT_ISSUER_DOMAIN debe ser un origen HTTPS sin ruta.");
  }
  return origenUnico ? url.origin : urlCruda;
}

function nombresAConfigurar({ cuentaId, publicUrl }) {
  return [
    "PEY_API_KEY",
    ...(cuentaId ? ["PEY_BANK_ACCOUNT_ID"] : []),
    "PAYVRO_OWNER_EMAILS",
    "CLERK_JWT_ISSUER_DOMAIN",
    ...(publicUrl ? ["PAYVRO_PUBLIC_URL"] : []),
    "PAYVRO_MODE",
  ];
}

function crearAsignaciones({ apiKey, cuentaId, correos, issuerDomain, publicUrl }) {
  return [
    { nombre: "PEY_API_KEY", valor: apiKey },
    ...(cuentaId ? [{ nombre: "PEY_BANK_ACCOUNT_ID", valor: cuentaId }] : []),
    { nombre: "PAYVRO_OWNER_EMAILS", valor: correos },
    { nombre: "CLERK_JWT_ISSUER_DOMAIN", valor: issuerDomain },
    ...(publicUrl ? [{ nombre: "PAYVRO_PUBLIC_URL", valor: publicUrl }] : []),
    { nombre: "PAYVRO_MODE", valor: "live" },
  ];
}

function esBuffer(valor) {
  return Buffer.isBuffer(valor);
}

function limpiarSalidaProceso(resultado) {
  for (const salida of [resultado?.stdout, resultado?.stderr]) {
    if (esBuffer(salida)) salida.fill(0);
  }
}

function crearEjecutorConvex({ spawn = spawnSync, platform = process.platform } = {}) {
  return (argumentos, entrada) => spawn(platform === "win32" ? "npx.cmd" : "npx", argumentos, {
    ...(entrada ? { input: entrada } : {}),
    maxBuffer: 1024 * 1024,
    ...(platform === "win32" ? { shell: true } : {}),
  });
}

function capturarTexto(valor) {
  if (Buffer.isBuffer(valor)) return valor.toString("utf8");
  return typeof valor === "string" ? valor : "";
}

function obtenerDeploymentProduction(ejecutarConvex, aleatorio) {
  const nombreSonda = `_PAYVRO_CONFIGURAR_${aleatorio()}`;
  const resultado = ejecutarConvex(["convex", "env", "get", "--prod", nombreSonda]);
  let captura = `${capturarTexto(resultado?.stdout)}\n${capturarTexto(resultado?.stderr)}`;
  try {
    const coincidencia = captura.replace(REGEX_ANSI, "").match(REGEX_DEPLOYMENT);
    if (resultado?.error || !coincidencia) {
      fallo("No se pudo identificar el deployment Production; no se escribió nada.");
    }
    return coincidencia[1];
  } finally {
    captura = "";
    limpiarSalidaProceso(resultado);
  }
}

async function validarLlavePey(apiKey, fetchPey) {
  const opciones = {
    method: "GET",
    headers: { Authorization: `Bearer ${apiKey}` },
    signal: AbortSignal.timeout(10_000),
  };
  try {
    const respuesta = await fetchPey(`${PEY_BASE}/transaction/api-key`, opciones);
    return respuesta.status;
  } catch {
    fallo("No se pudo validar la llave con pey por un error de red.");
  } finally {
    opciones.headers.Authorization = "";
  }
}

async function validarCuentaPey(cuentaId, apiKey, fetchPey) {
  const opciones = {
    method: "GET",
    headers: { Authorization: `Bearer ${apiKey}` },
    signal: AbortSignal.timeout(10_000),
  };
  try {
    const respuesta = await fetchPey(`${PEY_BASE}/bank-account/${encodeURIComponent(cuentaId)}`, opciones);
    if (respuesta.status !== 200) return "no disponible";
    let cuerpo;
    try {
      cuerpo = await respuesta.json();
    } catch {
      return "no disponible";
    }
    return ESTADOS_CUENTA.has(cuerpo?.codiStatus) ? cuerpo.codiStatus : "desconocido";
  } catch {
    return "no disponible";
  } finally {
    opciones.headers.Authorization = "";
  }
}

function respuestaEstado(resultado) {
  return Number.isInteger(resultado?.status) ? resultado.status : null;
}

export async function configurar({
  argv = process.argv.slice(2),
  preguntarTexto,
  preguntarOculto,
  fetchPey = globalThis.fetch,
  ejecutarConvex = crearEjecutorConvex(),
  mostrar = (texto) => process.stdout.write(`${texto}\n`),
  reportar = (texto) => process.stderr.write(`${texto}\n`),
  aleatorio = () => randomBytes(16).toString("hex"),
} = {}) {
  let apiKey = "";
  let cuentaId = "";
  let asignaciones = [];
  try {
    if (argv.some((argumento) => argumento !== "--dry-run") || argv.filter((argumento) => argumento === "--dry-run").length > 1) {
      fallo("Uso: npm run configurar [-- --dry-run].");
    }
    if (typeof preguntarTexto !== "function" || typeof preguntarOculto !== "function") {
      fallo("Se requiere una terminal interactiva para configurar PAYVRO OS.");
    }

    apiKey = validarLlave(await preguntarOculto("Llave de pey (sk_live_…): "));
    const statusLlave = await validarLlavePey(apiKey, fetchPey);
    mostrar(`HTTP ${statusLlave}`);
    if (statusLlave !== 200) return 1;

    cuentaId = validarIdCuenta(await preguntarTexto("Id de cuenta bancaria de pey (ULID, opcional; Enter para omitir): "));
    if (cuentaId) {
      const codiStatus = await validarCuentaPey(cuentaId, apiKey, fetchPey);
      mostrar(`codiStatus: ${codiStatus}`);
      if (codiStatus !== "ACTIVE") {
        mostrar("La cuenta no está ACTIVE.");
        if ((await preguntarTexto("¿Continuar de todos modos? Escribe si: ")).trim() !== "si") {
          mostrar("Cancelado; no se escribió nada.");
          return 1;
        }
      }
    }

    const correos = validarCorreos(await preguntarTexto("Correos dueños separados por coma: "));
    const issuerDomain = parsearHttps(
      await preguntarTexto("CLERK_JWT_ISSUER_DOMAIN (origen HTTPS): "),
      { origenUnico: true, sinDiagonalFinal: false },
    );
    const publicUrlEntrada = await preguntarTexto("PAYVRO_PUBLIC_URL (opcional, HTTPS sin diagonal final; Enter para omitir): ");
    const publicUrl = publicUrlEntrada.trim() === ""
      ? ""
      : parsearHttps(publicUrlEntrada, { origenUnico: false, sinDiagonalFinal: true });
    const nombres = nombresAConfigurar({ cuentaId, publicUrl });

    if (argv.includes("--dry-run")) {
      mostrar("Dry run: no se escribió nada en Convex. Variables que se configurarían:");
      for (const nombre of nombres) mostrar(nombre);
      return 0;
    }

    const deployment = obtenerDeploymentProduction(ejecutarConvex, aleatorio);
    mostrar(`Deployment Production destino: ${deployment}`);
    mostrar("Variables que se configurarán:");
    for (const nombre of nombres) mostrar(nombre);
    if ((await preguntarTexto("Para confirmar la escritura, escribe si: ")).trim() !== "si") {
      mostrar("Cancelado; no se escribió nada.");
      return 1;
    }

    asignaciones = crearAsignaciones({ apiKey, cuentaId, correos, issuerDomain, publicUrl });
    for (const asignacion of asignaciones) {
      const entrada = Buffer.from(asignacion.valor, "utf8");
      let resultado;
      try {
        resultado = ejecutarConvex(["convex", "env", "set", "--prod", asignacion.nombre], entrada);
      } finally {
        entrada.fill(0);
      }
      const status = respuestaEstado(resultado);
      limpiarSalidaProceso(resultado);
      if (resultado?.error || status !== 0) {
        reportar(`No se pudo configurar ${asignacion.nombre}; se detuvo el proceso y no se mostraron detalles.`);
        return 1;
      }
      mostrar(`${asignacion.nombre}: configurada`);
      asignacion.valor = "";
    }

    mostrar("Siguiente paso: npx convex run --prod diagnostico:revisar");
    mostrar("npm run doctor revisa .env.local (dev), no el deployment Production.");
    return 0;
  } catch (error) {
    reportar(error instanceof ConfiguracionError
      ? error.message
      : "No se pudo completar la configuración; no se mostraron detalles.");
    return 1;
  } finally {
    apiKey = "";
    cuentaId = "";
    for (const asignacion of asignaciones) asignacion.valor = "";
    asignaciones = [];
  }
}

export function leerOculto(pregunta, input = process.stdin, output = process.stdout) {
  if (!input.isTTY || typeof input.setRawMode !== "function") {
    return Promise.reject(new ConfiguracionError("La terminal no permite entrada oculta; ejecuta el comando en una terminal interactiva."));
  }

  emitKeypressEvents(input);
  return new Promise((resolve, reject) => {
    let valor = "";
    let cerrado = false;
    const rawAnterior = Boolean(input.isRaw);

    const cerrar = (error) => {
      if (cerrado) return;
      cerrado = true;
      input.off("keypress", alPresionar);
      input.off("error", alFallar);
      try {
        input.setRawMode(rawAnterior);
      } catch {
        // Best-effort terminal restoration; never expose typed input.
      }
      input.pause();
      output.write("\n");
      const resultado = valor;
      valor = "";
      if (error) reject(error);
      else resolve(resultado);
    };
    const alFallar = () => cerrar(new ConfiguracionError("Falló la entrada de la terminal."));
    const alPresionar = (caracter, tecla = {}) => {
      if (tecla.ctrl && tecla.name === "c") {
        cerrar(new ConfiguracionError("Entrada cancelada."));
      } else if (["return", "enter"].includes(tecla.name) || caracter === "\r" || caracter === "\n") {
        cerrar();
      } else if (tecla.name === "backspace") {
        valor = [...valor].slice(0, -1).join("");
      } else if (typeof caracter === "string" && caracter.length > 0 && !tecla.ctrl && !tecla.meta) {
        valor += caracter;
      }
    };

    input.on("keypress", alPresionar);
    input.once("error", alFallar);
    try {
      input.setRawMode(true);
      input.resume();
      output.write(pregunta);
    } catch {
      cerrar(new ConfiguracionError("La terminal no permite entrada oculta."));
    }
  });
}

function preguntarVisible(pregunta, input = process.stdin, output = process.stdout) {
  const interfaz = createInterface({ input, output });
  return interfaz.question(pregunta).finally(() => interfaz.close());
}

async function main() {
  const codigo = await configurar({
    preguntarTexto: (pregunta) => preguntarVisible(pregunta),
    preguntarOculto: (pregunta) => leerOculto(pregunta),
  });
  process.exitCode = codigo;
}

const invocado = process.argv[1] && fileURLToPath(import.meta.url) === path.resolve(process.argv[1]);
if (invocado) void main();
