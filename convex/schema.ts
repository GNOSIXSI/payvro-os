import { defineSchema, defineTable } from "convex/server";
import { v } from "convex/values";
import { tablasMotor } from "./motor/tablas";

const modoAgente = v.union(v.literal("demo"), v.literal("live"));

export const herramientaAgenteValidator = v.union(
  v.literal("resumen_hoy"),
  v.literal("cobros_revision"),
  v.literal("estado_sistema"),
  v.literal("borrador_cobro"),
  v.literal("bitacora_reciente"),
  v.literal("guia"),
);

export const datosAgenteValidator = v.union(
  v.object({
    tipo: v.literal("resumen_hoy"),
    verificadoHoyCentavos: v.number(),
    porLiberar: v.number(),
    enRevision: v.number(),
    esperandoPago: v.number(),
    liberadosTotal: v.number(),
    totalCobros: v.number(),
    ultimoCobro: v.optional(
      v.object({
        publicId: v.string(),
        folio: v.number(),
        concepto: v.string(),
        montoCentavos: v.number(),
        estado: v.string(),
      }),
    ),
  }),
  v.object({
    tipo: v.literal("cobros_revision"),
    total: v.number(),
    items: v.array(
      v.object({
        publicId: v.string(),
        folio: v.number(),
        concepto: v.string(),
        montoCentavos: v.number(),
        motivo: v.optional(v.string()),
        creadoEn: v.number(),
      }),
    ),
  }),
  v.object({
    tipo: v.literal("estado_sistema"),
    modo: modoAgente,
    nombreNegocio: v.string(),
    cuentaLista: v.boolean(),
    estadoCuentaPey: v.string(),
    cobrosPausados: v.boolean(),
    cuentaVigenciaHasta: v.optional(v.number()),
  }),
  v.object({
    tipo: v.literal("borrador_cobro"),
    concepto: v.string(),
    montoCentavos: v.number(),
    montoTexto: v.string(),
    urlNuevo: v.string(),
    valido: v.boolean(),
  }),
  v.object({
    tipo: v.literal("bitacora_reciente"),
    items: v.array(
      v.object({
        publicId: v.string(),
        seq: v.number(),
        tipo: v.string(),
        cobroPublicId: v.optional(v.string()),
        folio: v.optional(v.number()),
        motivo: v.optional(v.string()),
        en: v.number(),
      }),
    ),
  }),
  v.object({
    tipo: v.literal("guia"),
    sugerencias: v.array(
      v.object({
        etiqueta: v.string(),
        consulta: v.string(),
      }),
    ),
  }),
);

export default defineSchema({
  ...tablasMotor,
  sesionesAgente: defineTable({
    negocioId: v.id("negocios"),
    modo: modoAgente,
    titulo: v.string(),
    creadaEn: v.number(),
    actualizadaEn: v.number(),
  }).index("by_negocio_modo_actualizada", ["negocioId", "modo", "actualizadaEn"]),
  mensajesAgente: defineTable({
    sesionId: v.id("sesionesAgente"),
    negocioId: v.id("negocios"),
    modo: modoAgente,
    rol: v.union(v.literal("dueno"), v.literal("agente")),
    texto: v.string(),
    herramienta: v.optional(herramientaAgenteValidator),
    datos: v.optional(datosAgenteValidator),
    creadoEn: v.number(),
  }).index("by_sesion_creado", ["sesionId", "creadoEn"]),
});
