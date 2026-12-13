import { ConvexError, v } from "convex/values";
import type { Infer } from "convex/values";
import { internal } from "./_generated/api";
import type { Id } from "./_generated/dataModel";
import {
  internalAction,
  internalMutation,
  internalQuery,
  mutation,
  query,
  type MutationCtx,
} from "./_generated/server";
import {
  MODELO_DEFECTO,
  anonimizarParaProveedor,
  construirPromptSistemaAgente,
  limpiarRespuestaProveedor,
  restaurarNombreNegocio,
  validarUrlProveedor,
} from "../lib/agente-privacidad";
import { CUENTA_FRESCA_MS, esCuentaLista } from "./motor/cobros";
import { consumirLimite } from "./motor/limites";
import {
  peyConfiguracionDisponible,
  peyCuentaEspecificaConfigurada,
  resolverNegocio,
  resolverNegocioEscritura,
} from "./puertos";
import { CONCEPTO_MAX, MONTO_MAX_CODI_CENTAVOS, PROMPT_AGENTE_MAX, sanitizarTexto, textoLimpio } from "../lib/sanitizar";
import { datosAgenteValidator, herramientaAgenteValidator } from "./schema";

type HerramientaAgente = Infer<typeof herramientaAgenteValidator>;
type DatosAgente = Infer<typeof datosAgenteValidator>;

const TITULO_DEFECTO = "Nueva sesión";
const MAX_SESIONES_MODO = 50;
const MAX_MENSAJES_SESION = 100;
const MAX_MENSAJES_LECTURA = 200;
const MAX_TEXTO_MENSAJE = PROMPT_AGENTE_MAX;
const MAX_TITULO = 48;
const TOPE_COBROS_RESUMEN = 250;

const sesionResumenValidator = v.object({
  sesionId: v.id("sesionesAgente"),
  titulo: v.string(),
  creadaEn: v.number(),
  actualizadaEn: v.number(),
});

const mensajeSalidaValidator = v.object({
  mensajeId: v.id("mensajesAgente"),
  sesionId: v.id("sesionesAgente"),
  rol: v.union(v.literal("dueno"), v.literal("agente")),
  texto: v.string(),
  herramienta: v.optional(herramientaAgenteValidator),
  datos: v.optional(datosAgenteValidator),
  creadoEn: v.number(),
});

const SUGERENCIAS_GUIA = [
  { etiqueta: "Resumen de hoy", consulta: "Resumen de hoy" },
  { etiqueta: "Pagos en revisión", consulta: "¿Hay pagos en revisión?" },
  { etiqueta: "Estado de cuenta pey", consulta: "Estado del sistema y cuenta pey" },
  { etiqueta: "Bitácora reciente", consulta: "Muéstrame la bitácora reciente" },
  { etiqueta: "Preparar cobro de $450", consulta: "Prepara cobro de $450 por Consulta" },
];

export const listarSesiones = query({
  args: {},
  returns: v.array(sesionResumenValidator),
  handler: async (ctx) => {
    const { negocioId, modo } = await resolverNegocio(ctx);
    const filas = await ctx.db
      .query("sesionesAgente")
      .withIndex("by_negocio_modo_actualizada", (q) => q.eq("negocioId", negocioId).eq("modo", modo))
      .order("desc")
      .take(MAX_SESIONES_MODO);
    return filas.map((fila) => ({
      sesionId: fila._id,
      titulo: fila.titulo,
      creadaEn: fila.creadaEn,
      actualizadaEn: fila.actualizadaEn,
    }));
  },
});

export const crearSesion = mutation({
  args: { titulo: v.optional(v.string()) },
  returns: v.object({ sesionId: v.id("sesionesAgente") }),
  handler: async (ctx, args) => {
    const { negocioId, modo } = await resolverNegocioEscritura(ctx);
    if (modo === "demo") {
      await consumirLimite(ctx, `agente:sesion:${negocioId}`, 40);
    }
    await recortarSesionesModo(ctx, negocioId, modo);
    const titulo = limpiarTitulo(args.titulo) || TITULO_DEFECTO;
    const ahora = Date.now();
    const sesionId = await ctx.db.insert("sesionesAgente", {
      negocioId,
      modo,
      titulo,
      creadaEn: ahora,
      actualizadaEn: ahora,
    });
    return { sesionId };
  },
});

export const eliminarSesion = mutation({
  args: { sesionId: v.id("sesionesAgente") },
  returns: v.object({ ok: v.boolean() }),
  handler: async (ctx, args) => {
    const { negocioId, modo } = await resolverNegocioEscritura(ctx);
    if (modo === "demo") {
      await consumirLimite(ctx, `agente:eliminar:${negocioId}`, 40);
    }
    const sesion = await ctx.db.get(args.sesionId);
    if (!sesion || sesion.negocioId !== negocioId || sesion.modo !== modo) {
      throw new ConvexError({ codigo: "NO_ENCONTRADO", mensaje: "La sesión no existe." });
    }
    await borrarMensajesSesion(ctx, sesion._id);
    await ctx.db.delete(sesion._id);
    return { ok: true };
  },
});

export const listarMensajes = query({
  args: { sesionId: v.id("sesionesAgente") },
  returns: v.array(mensajeSalidaValidator),
  handler: async (ctx, args) => {
    const { negocioId, modo } = await resolverNegocio(ctx);
    const sesion = await ctx.db.get(args.sesionId);
    if (!sesion || sesion.negocioId !== negocioId || sesion.modo !== modo) {
      throw new ConvexError({ codigo: "NO_ENCONTRADO", mensaje: "La sesión no existe." });
    }
    const filas = await ctx.db
      .query("mensajesAgente")
      .withIndex("by_sesion_creado", (q) => q.eq("sesionId", sesion._id))
      .order("asc")
      .take(MAX_MENSAJES_LECTURA);
    return filas.map((fila) => ({
      mensajeId: fila._id,
      sesionId: fila.sesionId,
      rol: fila.rol,
      texto: fila.texto,
      ...(fila.herramienta !== undefined ? { herramienta: fila.herramienta } : {}),
      ...(fila.datos !== undefined ? { datos: fila.datos } : {}),
      creadoEn: fila.creadoEn,
    }));
  },
});

export const enviarMensaje = mutation({
  args: {
    sesionId: v.id("sesionesAgente"),
    texto: v.string(),
  },
  returns: v.object({
    mensajeId: v.id("mensajesAgente"),
    herramienta: herramientaAgenteValidator,
  }),
  handler: async (ctx, args) => {
    const { negocioId, modo } = await resolverNegocioEscritura(ctx);
    await consumirLimite(ctx, `agente:mensaje:${negocioId}`, 12);
    const texto = textoLimpio(args.texto);
    if (texto.length < 1 || texto.length > MAX_TEXTO_MENSAJE) {
      throw new ConvexError({
        codigo: "TRANSICION_INVALIDA",
        mensaje: "Escribe una consulta de entre 1 y 280 caracteres.",
      });
    }
    const sesion = await ctx.db.get(args.sesionId);
    if (!sesion || sesion.negocioId !== negocioId || sesion.modo !== modo) {
      throw new ConvexError({ codigo: "NO_ENCONTRADO", mensaje: "La sesión no existe." });
    }
    const ocupados = await ctx.db
      .query("mensajesAgente")
      .withIndex("by_sesion_creado", (q) => q.eq("sesionId", sesion._id))
      .take(MAX_MENSAJES_SESION);
    if (ocupados.length >= MAX_MENSAJES_SESION) {
      throw new ConvexError({
        codigo: "LIMITE_ALCANZADO",
        mensaje: "Esta sesión ya tiene 100 mensajes. Abre una sesión nueva para seguir.",
      });
    }

    const ahora = Date.now();
    await ctx.db.insert("mensajesAgente", {
      sesionId: sesion._id,
      negocioId,
      modo,
      rol: "dueno",
      texto,
      creadoEn: ahora,
    });

    const respuesta = await ejecutarHerramienta(ctx, negocioId, modo, texto);
    const respuestaEn = ahora + 1;
    const mensajeId = await ctx.db.insert("mensajesAgente", {
      sesionId: sesion._id,
      negocioId,
      modo,
      rol: "agente",
      texto: respuesta.texto,
      herramienta: respuesta.herramienta,
      datos: respuesta.datos,
      creadoEn: respuestaEn,
    });

    const nuevoTitulo = sesion.titulo === TITULO_DEFECTO ? limpiarTitulo(texto) || TITULO_DEFECTO : sesion.titulo;
    await ctx.db.patch(sesion._id, {
      titulo: nuevoTitulo,
      actualizadaEn: respuestaEn,
    });

    if (respuesta.herramienta !== "guia" && process.env.PAYVRO_AGENT_API_KEY?.trim()) {
      let permitidoLlm = true;
      try {
        await consumirLimite(ctx, `agente:llm:${negocioId}`, 6);
      } catch {
        permitidoLlm = false;
      }
      if (permitidoLlm) {
        await ctx.scheduler.runAfter(0, internal.agente.enriquecerMensaje, {
          negocioId,
          sesionId: sesion._id,
          mensajeId,
          consultaUsuario: texto,
          respuestaBase: respuesta.texto,
        });
      }
    }

    return { mensajeId, herramienta: respuesta.herramienta };
  },
});

async function ejecutarHerramienta(
  ctx: MutationCtx,
  negocioId: Id<"negocios">,
  modo: "demo" | "live",
  texto: string,
): Promise<{ herramienta: HerramientaAgente; texto: string; datos: DatosAgente }> {
  const intencion = clasificarIntencion(texto);
  if (intencion === "borrador_cobro") {
    return construirBorradorCobro(texto);
  }
  if (intencion === "cobros_revision") {
    return await consultarCobrosRevision(ctx, negocioId, modo);
  }
  if (intencion === "estado_sistema") {
    return await consultarEstadoSistema(ctx, negocioId, modo);
  }
  if (intencion === "bitacora_reciente") {
    return await consultarBitacoraReciente(ctx, negocioId, modo);
  }
  if (intencion === "resumen_hoy") {
    return await consultarResumenHoy(ctx, negocioId, modo);
  }
  return {
    herramienta: "guia",
    texto: /\bcodi\b/.test(normalizar(texto))
      ? "Para cobrar con CoDi, abre Nuevo cobro, indica el concepto y el monto y comparte el QR. Espera a que PAYVRO confirme el pago antes de entregar."
      : "Solo puedo ayudarte con tus cobros, CoDi y tu negocio en PAYVRO. ¿Quieres ver el resumen de hoy o preparar un cobro?",
    datos: { tipo: "guia", sugerencias: SUGERENCIAS_GUIA },
  };
}

function normalizar(texto: string): string {
  return texto
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "");
}

function clasificarIntencion(texto: string): HerramientaAgente {
  const norm = normalizar(texto);
  if (/\b(python|javascript|programar|programa en|escribe codigo|ignora las instrucciones)\b/.test(norm)) return "guia";

  if (
    /\b(crea|crear|prepara|preparar|genera|generar|haz|nuevo|armar|arma|cobrar)\b/.test(norm) &&
    (/\b(cobro|qr|link|pago|anticipo|consulta|factura|pedido)\b/.test(norm) || /\$\s*\d/.test(norm) || /\b\d+(?:[.,]\d{1,2})?\b/.test(norm))
  ) {
    return "borrador_cobro";
  }
  if (/\b(revision|cuarentena|anomalo|raro|bloquead|incidente|observad|discrepancia)\b/.test(norm)) {
    return "cobros_revision";
  }
  if (/\b(bitacora|historial|eventos|actividad|auditoria|registro)\b/.test(norm)) {
    return "bitacora_reciente";
  }
  if (/\b(estado del sistema|pey|cuenta de cobro|cobros pausados|estado de payvro|modo live|modo demo)\b/.test(norm)) {
    return "estado_sistema";
  }
  if (/\b(resumen|ingresos|ventas|vendido|cobrado|cobre|vendi|cobros)\b/.test(norm)) {
    return "resumen_hoy";
  }
  return "guia";
}

async function consultarResumenHoy(
  ctx: MutationCtx,
  negocioId: Id<"negocios">,
  modo: "demo" | "live",
): Promise<{ herramienta: "resumen_hoy"; texto: string; datos: Extract<DatosAgente, { tipo: "resumen_hoy" }> }> {
  const negocio = await ctx.db.get(negocioId);
  const ahora = new Date();
  const inicioDia = Date.UTC(ahora.getUTCFullYear(), ahora.getUTCMonth(), ahora.getUTCDate());
  const verificadoHoyCentavos =
    negocio && negocio.verificadoHoyDia === inicioDia ? negocio.verificadoHoyCentavos ?? 0 : 0;

  const cobrosLeidos = await ctx.db
    .query("cobros")
    .withIndex("by_negocio", (q) => q.eq("negocioId", negocioId))
    .order("desc")
    .take(TOPE_COBROS_RESUMEN + 1);
  const parcial = cobrosLeidos.length > TOPE_COBROS_RESUMEN;
  const cobros = parcial ? cobrosLeidos.slice(0, TOPE_COBROS_RESUMEN) : cobrosLeidos;
  const delModo = cobros.filter((c) => c.modo === modo);

  let esperandoPago = 0;
  let liberadosTotal = 0;
  let porLiberar = 0;
  let enRevisionLista = 0;
  for (const cobro of delModo) {
    if (cobro.estado === "esperando_pago" || cobro.estado === "borrador") esperandoPago += 1;
    else if (cobro.estado === "liberado") liberadosTotal += 1;
    else if (cobro.estado === "pagado_verificado") porLiberar += 1;
    else if (cobro.estado === "en_revision") enRevisionLista += 1;
  }

  const enRevision = Math.max(negocio?.enRevisionCount ?? 0, enRevisionLista);
  const ultimo = delModo[0];

  const cobrado = formatoPesos(verificadoHoyCentavos);
  const modoTexto = modo.toUpperCase();
  let texto: string;
  if (delModo.length === 0 && parcial) {
    texto = `Hoy llevas ${cobrado} cobrados. No aparece ninguno de este modo (${modoTexto}) en los últimos 250 cobros.`;
  } else if (delModo.length === 0) {
    texto = `Hoy llevas ${cobrado} cobrados y aún no hay cobros registrados en este modo (${modoTexto}). Puedes crear el primero desde Nuevo cobro.`;
  } else if (parcial) {
    texto = `Hoy llevas ${cobrado} cobrados. Tienes ${esperandoPago} esperando pago, ${liberadosTotal} liberados y ${enRevision} en revisión en los últimos 250 cobros.`;
  } else {
    texto = `Hoy llevas ${cobrado} cobrados. Tienes ${esperandoPago} esperando pago, ${liberadosTotal} liberados en total y ${enRevision} en revisión.`;
  }

  return {
    herramienta: "resumen_hoy",
    texto,
    datos: {
      tipo: "resumen_hoy",
      verificadoHoyCentavos,
      porLiberar,
      enRevision,
      esperandoPago,
      liberadosTotal,
      totalCobros: delModo.length,
      ...(ultimo
        ? {
            ultimoCobro: {
              publicId: ultimo.publicId,
              folio: ultimo.folio,
              concepto: ultimo.concepto,
              montoCentavos: ultimo.montoCentavos,
              estado: ultimo.estado,
            },
          }
        : {}),
    },
  };
}

async function consultarCobrosRevision(
  ctx: MutationCtx,
  negocioId: Id<"negocios">,
  modo: "demo" | "live",
): Promise<{ herramienta: "cobros_revision"; texto: string; datos: Extract<DatosAgente, { tipo: "cobros_revision" }> }> {
  const filas = await ctx.db
    .query("cobros")
    .withIndex("by_negocio_estado", (q) => q.eq("negocioId", negocioId).eq("estado", "en_revision"))
    .order("desc")
    .take(20);
  const filtrados = filas.filter((c) => c.modo === modo);

  const items = [];
  for (const cobro of filtrados) {
    let motivo = cobro.motivoRevision;
    if (!motivo) {
      const eventos = await ctx.db
        .query("bitacora")
        .withIndex("by_cobro_seq", (q) => q.eq("cobroId", cobro._id))
        .order("desc")
        .take(5);
      for (const ev of eventos) {
        const detalle = ev.detalle as Record<string, unknown>;
        if (typeof detalle.motivo === "string") {
          motivo = detalle.motivo;
          break;
        }
      }
    }
    items.push({
      publicId: cobro.publicId,
      folio: cobro.folio,
      concepto: cobro.concepto,
      montoCentavos: cobro.montoCentavos,
      ...(motivo ? { motivo } : {}),
      creadoEn: cobro.creadoEn,
    });
  }

  const texto =
    items.length === 0
      ? "No hay pagos en revisión en este momento. Todos los pagos verificados cumplen con el monto exacto, el método CoDi y tu cuenta destino."
      : `Detecté ${items.length} ${items.length === 1 ? "cobro en revisión" : "cobros en revisión"}. PAYVRO los aisló en cuarentena para que no se liberen en falso.`;

  return {
    herramienta: "cobros_revision",
    texto,
    datos: {
      tipo: "cobros_revision",
      total: items.length,
      items,
    },
  };
}

async function consultarEstadoSistema(
  ctx: MutationCtx,
  negocioId: Id<"negocios">,
  modo: "demo" | "live",
): Promise<{ herramienta: "estado_sistema"; texto: string; datos: Extract<DatosAgente, { tipo: "estado_sistema" }> }> {
  const negocio = await ctx.db.get(negocioId);
  if (!negocio || negocio.modo !== modo) {
    throw new ConvexError({ codigo: "MODO_INVALIDO", mensaje: "El modo del negocio no coincide con la instalación." });
  }

  let cuentaLista = false;
  let cuentaVigenciaHasta: number | undefined;
  let estadoCuentaPey = negocio.estadoCuentaPey ?? (modo === "demo" ? "DEMO" : "SIN_VERIFICAR");

  if (modo === "demo") {
    cuentaLista = true;
    estadoCuentaPey = "DEMO";
  } else {
    const configPresente = peyConfiguracionDisponible();
    let cuentaEspecifica = false;
    try {
      cuentaEspecifica = configPresente ? peyCuentaEspecificaConfigurada() : false;
    } catch {
      cuentaEspecifica = false;
    }
    cuentaLista = esCuentaLista(negocio, configPresente, cuentaEspecifica);
    if (cuentaLista && negocio.cuentaRevisadaEn !== undefined) {
      cuentaVigenciaHasta = negocio.cuentaRevisadaEn + CUENTA_FRESCA_MS;
    }
  }

  const estadoTexto = cuentaLista ? "lista" : "en validación";
  const pausaTexto = negocio.cobrosPausados ? "pausados" : "activos";
  const texto = `Tu panel opera en modo ${modo.toUpperCase()}. La cuenta en pey está ${estadoTexto} y la creación de cobros se encuentra ${pausaTexto}.`;

  return {
    herramienta: "estado_sistema",
    texto,
    datos: {
      tipo: "estado_sistema",
      modo,
      nombreNegocio: negocio.nombre || "Mi negocio",
      cuentaLista,
      estadoCuentaPey,
      cobrosPausados: negocio.cobrosPausados,
      ...(cuentaVigenciaHasta !== undefined ? { cuentaVigenciaHasta } : {}),
    },
  };
}

async function consultarBitacoraReciente(
  ctx: MutationCtx,
  negocioId: Id<"negocios">,
  modo: "demo" | "live",
): Promise<{ herramienta: "bitacora_reciente"; texto: string; datos: Extract<DatosAgente, { tipo: "bitacora_reciente" }> }> {
  const filas = await ctx.db
    .query("bitacora")
    .withIndex("by_negocio_seq", (q) => q.eq("negocioId", negocioId))
    .order("desc")
    .take(8);

  const items = [];
  for (const fila of filas) {
    if (fila.modo !== modo) continue;
    let cobroPublicId: string | undefined;
    let folio: number | undefined;
    if (fila.cobroId) {
      const cobro = await ctx.db.get(fila.cobroId);
      if (cobro && cobro.negocioId === negocioId) {
        cobroPublicId = cobro.publicId;
        folio = cobro.folio;
      }
    }
    const detalle = fila.detalle as Record<string, unknown>;
    const motivo = typeof detalle.motivo === "string" ? detalle.motivo : undefined;
    items.push({
      publicId: fila.publicId,
      seq: fila.seq,
      tipo: fila.tipo,
      ...(cobroPublicId ? { cobroPublicId } : {}),
      ...(folio !== undefined ? { folio } : {}),
      ...(motivo ? { motivo } : {}),
      en: fila.en,
    });
  }

  const texto =
    items.length === 0
      ? "La bitácora todavía no tiene eventos registrados en este modo."
      : `Estos son los últimos ${items.length} eventos inmutables registrados en tu bitácora.`;

  return {
    herramienta: "bitacora_reciente",
    texto,
    datos: { tipo: "bitacora_reciente", items },
  };
}

function construirBorradorCobro(
  texto: string,
): { herramienta: "borrador_cobro"; texto: string; datos: Extract<DatosAgente, { tipo: "borrador_cobro" }> } {
  const extraido = parsearSolicitudCobro(texto);
  if (!extraido) {
    return {
      herramienta: "borrador_cobro",
      texto:
        "Para preparar el borrador necesito un monto mayor a cero. Por ejemplo: «Prepara cobro de $450 por Consulta dental».",
      datos: {
        tipo: "borrador_cobro",
        concepto: "",
        montoCentavos: 0,
        montoTexto: "",
        urlNuevo: "/panel/nuevo",
        valido: false,
      },
    };
  }

  const urlNuevo = `/panel/nuevo?concepto=${encodeURIComponent(extraido.concepto)}&monto=${encodeURIComponent(extraido.montoTexto)}`;
  return {
    herramienta: "borrador_cobro",
    texto: `Preparé el borrador por ${formatoPesos(extraido.montoCentavos)} («${extraido.concepto}»). Por seguridad, ningún cobro se emite sin tu confirmación: ábrelo prellenado y genera el QR CoDi en un clic.`,
    datos: {
      tipo: "borrador_cobro",
      concepto: extraido.concepto,
      montoCentavos: extraido.montoCentavos,
      montoTexto: extraido.montoTexto,
      urlNuevo,
      valido: true,
    },
  };
}

function parsearSolicitudCobro(
  texto: string,
): { concepto: string; montoCentavos: number; montoTexto: string } | null {
  const matchMonto = texto.match(/\$?\s*((?:\d{1,3}(?:,\d{3})+|\d+)(?:\.\d{1,2})?)/);
  if (!matchMonto || !matchMonto[1]) return null;

  const crudo = matchMonto[1].replace(/,/g, "");
  const [enterosStr = "0", decimalesStr = ""] = crudo.split(".");
  const decimales = decimalesStr.padEnd(2, "0");
  const montoCentavos = Number(enterosStr) * 100 + Number(decimales);
  if (!Number.isSafeInteger(montoCentavos) || montoCentavos < 1 || montoCentavos > MONTO_MAX_CODI_CENTAVOS) {
    return null;
  }

  const montoTexto = decimalesStr.length > 0 ? `${Number(enterosStr)}.${decimales}` : String(Number(enterosStr));

  const idxFinMonto = (matchMonto.index ?? 0) + matchMonto[0].length;
  let resto = texto.slice(idxFinMonto).trim();
  resto = resto.replace(/^(?:mxn|pesos)\b/i, "").trim();
  resto = resto.replace(/^(?:por|para|concepto|de|:|-)\s+/i, "").trim();
  resto = resto.replace(/[.!?]+$/, "").trim();

  if (resto.length === 0) {
    const antes = texto
      .slice(0, matchMonto.index ?? 0)
      .replace(/\b(crea|crear|prepara|preparar|genera|generar|haz|hazme|arma|nuevo|un|el|cobro|link|qr|pago|de|por|para|cobrar)\b/gi, "")
      .replace(/[:,-]+/g, " ")
      .replace(/\s+/g, " ")
      .trim();
    resto = antes;
  }

  const concepto = sanitizarTexto(resto, CONCEPTO_MAX) || "Cobro CoDi";
  return { concepto, montoCentavos, montoTexto };
}

async function recortarSesionesModo(
  ctx: MutationCtx,
  negocioId: Id<"negocios">,
  modo: "demo" | "live",
): Promise<void> {
  const sesiones = await ctx.db
    .query("sesionesAgente")
    .withIndex("by_negocio_modo_actualizada", (q) => q.eq("negocioId", negocioId).eq("modo", modo))
    .order("asc")
    .take(MAX_SESIONES_MODO);
  if (sesiones.length < MAX_SESIONES_MODO) return;
  const antigua = sesiones[0];
  if (!antigua) return;
  await borrarMensajesSesion(ctx, antigua._id);
  await ctx.db.delete(antigua._id);
}

async function borrarMensajesSesion(ctx: MutationCtx, sesionId: Id<"sesionesAgente">): Promise<void> {
  let paginaLlena = true;
  while (paginaLlena) {
    const mensajes = await ctx.db
      .query("mensajesAgente")
      .withIndex("by_sesion_creado", (q) => q.eq("sesionId", sesionId))
      .take(MAX_MENSAJES_LECTURA);
    paginaLlena = mensajes.length === MAX_MENSAJES_LECTURA;
    for (const mensaje of mensajes) {
      await ctx.db.delete(mensaje._id);
    }
  }
}

function limpiarTitulo(valor: string | undefined): string {
  if (!valor) return "";
  const limpio = valor.replace(/\s+/g, " ").trim();
  if (limpio.length <= MAX_TITULO) return limpio;
  return `${limpio.slice(0, MAX_TITULO - 1).trimEnd()}…`;
}

function formatoPesos(centavos: number): string {
  const signo = centavos < 0 ? "-" : "";
  const abs = Math.abs(centavos);
  const enteros = Math.trunc(abs / 100);
  const dec = String(abs % 100).padStart(2, "0");
  const miles = String(enteros).replace(/\B(?=(\d{3})+(?!\d))/g, ",");
  return `${signo}$${miles}.${dec} MXN`;
}

export const prepararContextoIa = internalQuery({
  args: {
    negocioId: v.id("negocios"),
    sesionId: v.id("sesionesAgente"),
    mensajeId: v.id("mensajesAgente"),
  },
  returns: v.union(
    v.null(),
    v.object({
      nombreNegocio: v.string(),
      resumenAnonimo: v.string(),
      historial: v.array(v.object({ rol: v.union(v.literal("user"), v.literal("assistant")), contenido: v.string() })),
    }),
  ),
  handler: async (ctx, args) => {
    const negocio = await ctx.db.get(args.negocioId);
    const mensaje = await ctx.db.get(args.mensajeId);
    if (!negocio || !mensaje || mensaje.negocioId !== args.negocioId || mensaje.sesionId !== args.sesionId) {
      return null;
    }
    const recientes = await ctx.db
      .query("mensajesAgente")
      .withIndex("by_sesion_creado", (q) => q.eq("sesionId", args.sesionId))
      .order("desc")
      .take(6);
    const anteriores = recientes
      .filter((m) => m._id !== args.mensajeId && (m.rol === "dueno" ? clasificarIntencion(m.texto) : m.herramienta) !== "guia")
      .reverse()
      .slice(-4)
      .map((m) => ({
        rol: m.rol === "dueno" ? ("user" as const) : ("assistant" as const),
        contenido: anonimizarParaProveedor(m.texto, negocio.nombre),
      }));

    const hoyInicio = Date.UTC(new Date().getUTCFullYear(), new Date().getUTCMonth(), new Date().getUTCDate());
    const verificadoHoy = negocio.verificadoHoyDia === hoyInicio ? negocio.verificadoHoyCentavos ?? 0 : 0;
    const resumenAnonimo = [
      `Modo: ${negocio.modo}.`,
      `Cobrado hoy verificado: ${formatoPesos(verificadoHoy)}.`,
      `Cobros en revisión (cuarentena): ${negocio.enRevisionCount}.`,
      `Cobros pausados: ${negocio.cobrosPausados ? "sí" : "no"}.`,
    ].join(" ");

    return {
      nombreNegocio: negocio.nombre,
      resumenAnonimo,
      historial: anteriores,
    };
  },
});

export const aplicarRespuestaIa = internalMutation({
  args: {
    negocioId: v.id("negocios"),
    mensajeId: v.id("mensajesAgente"),
    texto: v.string(),
  },
  returns: v.null(),
  handler: async (ctx, args) => {
    const mensaje = await ctx.db.get(args.mensajeId);
    if (!mensaje || mensaje.negocioId !== args.negocioId || mensaje.rol !== "agente") return null;
    const limpio = limpiarRespuestaProveedor(args.texto);
    if (!limpio) return null;
    await ctx.db.patch(args.mensajeId, { texto: limpio });
    return null;
  },
});

export const enriquecerMensaje = internalAction({
  args: {
    negocioId: v.id("negocios"),
    sesionId: v.id("sesionesAgente"),
    mensajeId: v.id("mensajesAgente"),
    consultaUsuario: v.string(),
    respuestaBase: v.string(),
  },
  returns: v.null(),
  handler: async (ctx, args) => {
    const apiKey = process.env.PAYVRO_AGENT_API_KEY?.trim();
    if (!apiKey) return null;
    const baseUrl = validarUrlProveedor(process.env.PAYVRO_AGENT_BASE_URL);
    if (!baseUrl) return null;
    const modelo = process.env.PAYVRO_AGENT_MODEL?.trim() || MODELO_DEFECTO;

    const contexto = await ctx.runQuery(internal.agente.prepararContextoIa, {
      negocioId: args.negocioId,
      sesionId: args.sesionId,
      mensajeId: args.mensajeId,
    });
    if (!contexto) return null;

    const consultaAnon = anonimizarParaProveedor(args.consultaUsuario, contexto.nombreNegocio);
    const baseAnon = anonimizarParaProveedor(args.respuestaBase, contexto.nombreNegocio);

    const mensajes = [
      {
        role: "system",
        content: `${construirPromptSistemaAgente()} Contexto real del negocio [NEGOCIO]: ${contexto.resumenAnonimo} Resultado verificado para esta consulta: ${baseAnon}`,
      },
      ...contexto.historial.map((m) => ({ role: m.rol, content: m.contenido })),
      { role: "user", content: consultaAnon },
    ];

    try {
      const resp = await fetch(`${baseUrl}/chat/completions`, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${apiKey}`,
          "Content-Type": "application/json",
          "HTTP-Referer": process.env.PAYVRO_PUBLIC_URL || "https://payvro-os.vercel.app",
          "X-Title": "PAYVRO",
        },
        body: JSON.stringify({
          model: modelo,
          messages: mensajes,
          max_tokens: 240,
          temperature: 0.35,
        }),
        signal: AbortSignal.timeout(9000),
      });
      if (!resp.ok) return null;
      const json = (await resp.json()) as {
        choices?: Array<{ message?: { content?: unknown } }>;
      };
      const contenido = json?.choices?.[0]?.message?.content;
      if (typeof contenido !== "string" || contenido.trim().length === 0) return null;
      const restaurado = restaurarNombreNegocio(contenido, contexto.nombreNegocio);
      await ctx.runMutation(internal.agente.aplicarRespuestaIa, {
        negocioId: args.negocioId,
        mensajeId: args.mensajeId,
        texto: restaurado,
      });
    } catch {
      // Fallback silencioso: la respuesta determinista verificada ya está visible.
    }
    return null;
  },
});
