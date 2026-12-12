import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { convexTest } from "convex-test";
import { makeFunctionReference } from "convex/server";
import { api, internal } from "../../convex/_generated/api";
import schema from "../../convex/schema";

const correo = "dueno@example.invalid";
const perfil: { nombre: string; giro: "social"; colorMarca: "#076B76" } = {
  nombre: "Clínica Norte",
  giro: "social",
  colorMarca: "#076B76",
};
const modules = import.meta.glob<Record<string, unknown>>("../../convex/**/*.ts");
const instalar = makeFunctionReference<"mutation", typeof perfil, { creado: boolean }>("instalacion:instalarLive");
const harness = () => convexTest(schema, modules);
const autorizado = (t: ReturnType<typeof harness>) => t.withIdentity({ email: correo, emailVerified: true });

beforeEach(() => {
  vi.stubEnv("PAYVRO_MODE", "demo");
  vi.stubEnv("PAYVRO_OWNER_EMAILS", correo);
  vi.stubEnv("PEY_API_KEY", undefined);
  vi.stubEnv("PEY_BANK_ACCOUNT_ID", undefined);
});

afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
  vi.useRealTimers();
});

describe("agente en DEMO: sesiones persistentes y herramientas grounded", () => {
  it("crea sesiones, ejecuta todas las herramientas sobre datos reales y borra en cascada", async () => {
    const t = harness();
    await t.mutation(api.negocio.preparar, {});
    await t.mutation(api.negocio.actualizarPerfil, perfil);

    const { sesionId } = await t.mutation(api.agente.crearSesion, {});
    const sesionesIniciales = await t.query(api.agente.listarSesiones, {});
    expect(sesionesIniciales).toHaveLength(1);
    expect(sesionesIniciales[0]?.titulo).toBe("Nueva sesión");

    // Seed real cobros and immutable bitacora rows directly in DB to verify grounded queries.
    const ahora = Date.now();
    const inicioDia = Date.UTC(new Date().getUTCFullYear(), new Date().getUTCMonth(), new Date().getUTCDate());
    await t.run(async (ctx) => {
      const negocio = await ctx.db.query("negocios").withIndex("by_modo", (q) => q.eq("modo", "demo")).unique();
      if (!negocio) throw new Error("Falta negocio demo");
      await ctx.db.patch(negocio._id, {
        verificadoHoyDia: inicioDia,
        verificadoHoyCentavos: 85_000,
        enRevisionCount: 1,
        folioSiguiente: 4,
      });
      const cobroLiberadoId = await ctx.db.insert("cobros", {
        negocioId: negocio._id,
        modo: "demo",
        publicId: `cob_${"A".repeat(25)}1`,
        folio: 1,
        plantilla: "libre",
        concepto: "Consulta general",
        montoCentavos: 85_000,
        moneda: "MXN",
        estado: "liberado",
        expiraEn: ahora + 60_000,
        claveIdempotencia: "k-lib-1",
        creadoPor: { tipo: "simulador" },
        creadoEn: ahora - 3_000,
        actualizadoEn: ahora - 2_000,
        verificadoEn: ahora - 2_000,
        liberadoEn: ahora - 2_000,
      });
      const cobroEsperaId = await ctx.db.insert("cobros", {
        negocioId: negocio._id,
        modo: "demo",
        publicId: `cob_${"A".repeat(25)}2`,
        folio: 2,
        plantilla: "libre",
        concepto: "Limpieza dental",
        montoCentavos: 45_000,
        moneda: "MXN",
        estado: "esperando_pago",
        expiraEn: ahora + 60_000,
        claveIdempotencia: "k-esp-2",
        creadoPor: { tipo: "simulador" },
        creadoEn: ahora - 1_500,
        actualizadoEn: ahora - 1_500,
      });
      const cobroRevId = await ctx.db.insert("cobros", {
        negocioId: negocio._id,
        modo: "demo",
        publicId: `cob_${"A".repeat(25)}3`,
        folio: 3,
        plantilla: "libre",
        concepto: "Radiografía",
        montoCentavos: 30_000,
        moneda: "MXN",
        estado: "en_revision",
        motivoRevision: "monto_distinto",
        expiraEn: ahora + 60_000,
        claveIdempotencia: "k-rev-3",
        creadoPor: { tipo: "simulador" },
        creadoEn: ahora - 500,
        actualizadoEn: ahora - 500,
      });
      await ctx.db.insert("bitacora", {
        publicId: `bit_${"B".repeat(25)}1`,
        negocioId: negocio._id,
        modo: "demo",
        seq: 1,
        tipo: "cobro.liberado",
        cobroId: cobroLiberadoId,
        actor: { tipo: "sistema" },
        estadoAntes: "pagado_verificado",
        estadoDespues: "liberado",
        detalle: {},
        en: ahora - 2_000,
      });
      await ctx.db.insert("bitacora", {
        publicId: `bit_${"B".repeat(25)}2`,
        negocioId: negocio._id,
        modo: "demo",
        seq: 2,
        tipo: "cobro.creado",
        cobroId: cobroEsperaId,
        actor: { tipo: "simulador" },
        estadoDespues: "esperando_pago",
        detalle: {},
        en: ahora - 1_500,
      });
      await ctx.db.insert("bitacora", {
        publicId: `bit_${"B".repeat(25)}3`,
        negocioId: negocio._id,
        modo: "demo",
        seq: 3,
        tipo: "cobro.en_revision",
        cobroId: cobroRevId,
        actor: { tipo: "sistema" },
        estadoAntes: "esperando_pago",
        estadoDespues: "en_revision",
        detalle: { motivo: "monto_distinto" },
        en: ahora - 500,
      });
    });

    // 1. resumen_hoy updates default session title and returns exact DB totals.
    const rResumen = await t.mutation(api.agente.enviarMensaje, {
      sesionId,
      texto: "Resumen de hoy",
    });
    expect(rResumen.herramienta).toBe("resumen_hoy");

    const sesionesTrasPrompt = await t.query(api.agente.listarSesiones, {});
    expect(sesionesTrasPrompt[0]?.titulo).toBe("Resumen de hoy");

    // 2. cobros_revision returns quarantine items with real motivo.
    const rRevision = await t.mutation(api.agente.enviarMensaje, {
      sesionId,
      texto: "¿Hay pagos en revisión?",
    });
    expect(rRevision.herramienta).toBe("cobros_revision");

    // 3. estado_sistema reflects real pause state.
    await t.mutation(api.negocio.pausarCobros, { pausados: true });
    const rEstado = await t.mutation(api.agente.enviarMensaje, {
      sesionId,
      texto: "Estado del sistema y cuenta pey",
    });
    expect(rEstado.herramienta).toBe("estado_sistema");

    // 4. bitacora_reciente reads immutable bitacora rows.
    const rBitacora = await t.mutation(api.agente.enviarMensaje, {
      sesionId,
      texto: "Muéstrame la bitácora reciente",
    });
    expect(rBitacora.herramienta).toBe("bitacora_reciente");

    // 5. borrador_cobro prepares safe pre-filled URL and NEVER inserts a cobro in DB.
    const rBorrador = await t.mutation(api.agente.enviarMensaje, {
      sesionId,
      texto: "crea un cobro de $450 por consulta dental",
    });
    expect(rBorrador.herramienta).toBe("borrador_cobro");

    const conteoCobrosDespues = await t.run(async (ctx) => (await ctx.db.query("cobros").collect()).length);
    expect(conteoCobrosDespues).toBe(3);

    const mensajes = await t.query(api.agente.listarMensajes, { sesionId });
    expect(mensajes).toHaveLength(10);

    const mResumen = mensajes[1];
    expect(mResumen?.datos).toMatchObject({
      tipo: "resumen_hoy",
      verificadoHoyCentavos: 85_000,
      enRevision: 1,
      esperandoPago: 1,
      liberadosTotal: 1,
      totalCobros: 3,
      ultimoCobro: { folio: 3, concepto: "Radiografía" },
    });

    const mRevision = mensajes[3];
    expect(mRevision?.datos).toMatchObject({
      tipo: "cobros_revision",
      total: 1,
      items: [expect.objectContaining({ folio: 3, motivo: "monto_distinto", montoCentavos: 30_000 })],
    });

    const mEstado = mensajes[5];
    expect(mEstado?.datos).toMatchObject({
      tipo: "estado_sistema",
      modo: "demo",
      nombreNegocio: "Clínica Norte",
      cuentaLista: true,
      cobrosPausados: true,
    });

    const mBitacora = mensajes[7];
    expect(mBitacora?.datos).toMatchObject({
      tipo: "bitacora_reciente",
      items: expect.arrayContaining([
        expect.objectContaining({ tipo: "cobro.en_revision", folio: 3, motivo: "monto_distinto" }),
        expect.objectContaining({ tipo: "cobro.liberado", folio: 1 }),
      ]),
    });

    const mBorrador = mensajes[9];
    expect(mBorrador?.datos).toEqual({
      tipo: "borrador_cobro",
      concepto: "consulta dental",
      montoCentavos: 45_000,
      montoTexto: "450",
      urlNuevo: "/panel/nuevo?concepto=consulta%20dental&monto=450",
      valido: true,
    });

    // Rejects invalid empty or oversized messages.
    await expect(
      t.mutation(api.agente.enviarMensaje, { sesionId, texto: "   " }),
    ).rejects.toMatchObject({ data: { codigo: "TRANSICION_INVALIDA" } });
    await expect(
      t.mutation(api.agente.enviarMensaje, { sesionId, texto: "x".repeat(501) }),
    ).rejects.toMatchObject({ data: { codigo: "TRANSICION_INVALIDA" } });

    // Cascade delete cleans up session + all its messages.
    expect(await t.mutation(api.agente.eliminarSesion, { sesionId })).toEqual({ ok: true });
    expect(await t.query(api.agente.listarSesiones, {})).toEqual([]);
    expect(await t.run(async (ctx) => await ctx.db.query("mensajesAgente").collect())).toEqual([]);
    await expect(t.query(api.agente.listarMensajes, { sesionId })).rejects.toMatchObject({
      data: { codigo: "NO_ENCONTRADO" },
    });
  });
});

describe("agente en LIVE: autorización de dueño y aislamiento entre modos", () => {
  it("bloquea usuarios anónimos, ajenos y sin correo verificado, y aísla sesiones de otro modo", async () => {
    vi.stubEnv("PAYVRO_MODE", "live");
    vi.stubEnv("PEY_API_KEY", "pey-fixture-no-network");
    vi.stubEnv("PEY_BANK_ACCOUNT_ID", "01BBBBBBBBBBBBBBBBBBBBBBBB");
    const t = harness();
    await t.mutation(instalar, perfil);

    const dueno = autorizado(t);
    const ajeno = t.withIdentity({ email: "visitante@example.invalid", emailVerified: true });
    const noVerificado = t.withIdentity({ email: correo, emailVerified: false });

    // Authorized owner creates a LIVE session and inspects system health.
    const { sesionId } = await dueno.mutation(api.agente.crearSesion, { titulo: "Auditoría LIVE" });
    await dueno.mutation(api.agente.enviarMensaje, { sesionId, texto: "Estado del sistema y cuenta pey" });
    const mensajesAntes = await dueno.query(api.agente.listarMensajes, { sesionId });
    expect(mensajesAntes[1]?.datos).toMatchObject({
      tipo: "estado_sistema",
      modo: "live",
      cuentaLista: false,
    });

    // After cuenta LIVE becomes ACTIVE, estado_sistema reflects cuentaLista: true.
    const negocioLive = await t.run((ctx) =>
      ctx.db.query("negocios").withIndex("by_modo", (q) => q.eq("modo", "live")).unique(),
    );
    if (!negocioLive) throw new Error("Falta negocio live");
    await t.mutation(internal.motor.cuenta.guardarEstado, { negocioId: negocioLive._id, estado: "ACTIVE" });
    await dueno.mutation(api.agente.enviarMensaje, { sesionId, texto: "Estado del sistema" });
    const mensajesDespues = await dueno.query(api.agente.listarMensajes, { sesionId });
    expect(mensajesDespues[3]?.datos).toMatchObject({
      tipo: "estado_sistema",
      modo: "live",
      cuentaLista: true,
      estadoCuentaPey: "ACTIVE",
    });

    // Unauthorized actors are blocked on EVERY query and mutation.
    for (const cliente of [t, ajeno, noVerificado]) {
      await expect(cliente.query(api.agente.listarSesiones, {})).rejects.toMatchObject({
        data: { codigo: "NO_AUTORIZADO" },
      });
      await expect(cliente.mutation(api.agente.crearSesion, {})).rejects.toMatchObject({
        data: { codigo: "NO_AUTORIZADO" },
      });
      await expect(cliente.query(api.agente.listarMensajes, { sesionId })).rejects.toMatchObject({
        data: { codigo: "NO_AUTORIZADO" },
      });
      await expect(
        cliente.mutation(api.agente.enviarMensaje, { sesionId, texto: "Resumen de hoy" }),
      ).rejects.toMatchObject({ data: { codigo: "NO_AUTORIZADO" } });
      await expect(cliente.mutation(api.agente.eliminarSesion, { sesionId })).rejects.toMatchObject({
        data: { codigo: "NO_AUTORIZADO" },
      });
    }

    // Cross-mode isolation: a DEMO session stored in DB cannot be accessed or deleted in LIVE.
    const sesionDemoAjena = await t.run(async (ctx) => {
      return await ctx.db.insert("sesionesAgente", {
        negocioId: negocioLive._id,
        modo: "demo",
        titulo: "Sesión DEMO aislada",
        creadaEn: Date.now(),
        actualizadaEn: Date.now(),
      });
    });

    const visiblesLive = await dueno.query(api.agente.listarSesiones, {});
    expect(visiblesLive.map((s) => s.sesionId)).toEqual([sesionId]);
    await expect(dueno.query(api.agente.listarMensajes, { sesionId: sesionDemoAjena })).rejects.toMatchObject({
      data: { codigo: "NO_ENCONTRADO" },
    });
    await expect(
      dueno.mutation(api.agente.enviarMensaje, { sesionId: sesionDemoAjena, texto: "Resumen" }),
    ).rejects.toMatchObject({ data: { codigo: "NO_ENCONTRADO" } });
    await expect(dueno.mutation(api.agente.eliminarSesion, { sesionId: sesionDemoAjena })).rejects.toMatchObject({
      data: { codigo: "NO_ENCONTRADO" },
    });
    // Foreign session still intact.
    expect(await t.run((ctx) => ctx.db.get(sesionDemoAjena))).not.toBeNull();
  });
});
