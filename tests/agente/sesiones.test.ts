import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { convexTest } from "convex-test";
import { makeFunctionReference } from "convex/server";
import { nuevoId } from "@payvro/engine/ids";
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

async function contarFilas(t: ReturnType<typeof harness>, tabla: "cobros" | "bitacora" | "sesionesAgente" | "mensajesAgente") {
  return t.run(async (ctx) => (await ctx.db.query(tabla).collect()).length);
}

async function sembrarCobros(t: ReturnType<typeof harness>, cantidad: number, folioInicial: number) {
  await t.run(async (ctx) => {
    const negocio = await ctx.db.query("negocios").withIndex("by_modo", (q) => q.eq("modo", "demo")).unique();
    if (!negocio) throw new Error("Falta negocio demo");
    const ahora = Date.now();
    for (let n = 0; n < cantidad; n++) {
      const folio = folioInicial + n;
      await ctx.db.insert("cobros", {
        negocioId: negocio._id,
        modo: "demo",
        publicId: nuevoId("cob_"),
        folio,
        plantilla: "libre",
        concepto: "Consulta",
        montoCentavos: 100,
        moneda: "MXN",
        estado: "esperando_pago",
        expiraEn: ahora + 60_000,
        claveIdempotencia: `resumen-tope-${folio}`,
        creadoPor: { tipo: "simulador" },
        creadoEn: ahora + folio,
        actualizadoEn: ahora + folio,
      });
    }
  });
}

describe("agente en DEMO: topes de almacenamiento y cuota", () => {
  it("declina consultas ajenas localmente aunque incluyan palabras de negocio", async () => {
    vi.useFakeTimers();
    vi.stubEnv("PAYVRO_AGENT_API_KEY", "test-only");
    const t = harness();
    await t.mutation(api.negocio.preparar, {});
    const { sesionId } = await t.mutation(api.agente.crearSesion, {});
    const pendientes = () => t.run(async (ctx) => (await ctx.db.system.query("_scheduled_functions").collect())
      .filter((f) => f.name.includes("enriquecerMensaje")).length);
    for (const texto of ["Programa en Python un resumen de ventas", "¿Qué clima hace hoy?"]) {
      await t.mutation(api.agente.enviarMensaje, { sesionId, texto });
      expect((await t.query(api.agente.listarMensajes, { sesionId })).at(-1)?.texto).toContain("Solo puedo");
    }
    expect(await pendientes()).toBe(0);
    await t.mutation(api.agente.enviarMensaje, { sesionId, texto: "Resumen de hoy" });
    expect(await pendientes()).toBe(1);
  });

  it("limita mensajes LIVE por negocio incluso al abrir otra sesión y renueva la ventana", async () => {
    vi.useFakeTimers();
    vi.stubEnv("PAYVRO_MODE", "live");
    const base = harness();
    await base.mutation(instalar, perfil);
    const t = autorizado(base);
    const primera = await t.mutation(api.agente.crearSesion, {});
    const otra = await t.mutation(api.agente.crearSesion, {});
    for (let i = 0; i < 12; i++) {
      await t.mutation(api.agente.enviarMensaje, { ...primera, texto: "Resumen" });
    }
    const enviar = () => t.mutation(api.agente.enviarMensaje, { ...otra, texto: "Resumen" });
    await expect(enviar()).rejects.toMatchObject({ data: { codigo: "DEMASIADAS_SOLICITUDES" } });
    expect(await t.query(api.agente.listarMensajes, otra)).toHaveLength(0);
    vi.advanceTimersByTime(60_001);
    await expect(enviar()).resolves.toMatchObject({ herramienta: "resumen_hoy" });
  });

  it("rechaza crearSesion al cruzar la cuota DEMO de 40 por minuto y no guarda la excedente", async () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-11-26T00:00:00Z"));
    const t = harness();
    await t.mutation(api.negocio.preparar, {});

    for (let i = 0; i < 40; i++) {
      await t.mutation(api.agente.crearSesion, { titulo: `Cupo ${i}` });
    }

    await expect(t.mutation(api.agente.crearSesion, { titulo: "Excedente" })).rejects.toMatchObject({
      data: { codigo: "DEMASIADAS_SOLICITUDES" },
    });
    expect(await contarFilas(t, "sesionesAgente")).toBe(40);
  });

  it("prepara «Prepara cobro de $450 por Consulta» sin insertar cobros ni bitácora", async () => {
    const t = harness();
    await t.mutation(api.negocio.preparar, {});
    const { sesionId } = await t.mutation(api.agente.crearSesion, {});

    expect(await contarFilas(t, "cobros")).toBe(0);
    expect(await contarFilas(t, "bitacora")).toBe(0);

    const respuesta = await t.mutation(api.agente.enviarMensaje, {
      sesionId,
      texto: "Prepara cobro de $450 por Consulta",
    });
    expect(respuesta.herramienta).toBe("borrador_cobro");

    const mensajes = await t.query(api.agente.listarMensajes, { sesionId });
    expect(mensajes.at(-1)?.datos).toMatchObject({
      tipo: "borrador_cobro",
      concepto: "Consulta",
      montoCentavos: 45_000,
      montoTexto: "450",
      valido: true,
    });
    expect(await contarFilas(t, "cobros")).toBe(0);
    expect(await contarFilas(t, "bitacora")).toBe(0);
  });

  it("bloquea el escrito que pasaría de 100 mensajes y deja visibles los 100", async () => {
    const t = harness();
    await t.mutation(api.negocio.preparar, {});
    const { sesionId } = await t.mutation(api.agente.crearSesion, {});

    await t.run(async (ctx) => {
      const sesion = await ctx.db.get(sesionId);
      if (!sesion) throw new Error("Falta sesión");
      for (let i = 0; i < 98; i++) {
        await ctx.db.insert("mensajesAgente", {
          sesionId,
          negocioId: sesion.negocioId,
          modo: "demo",
          rol: i % 2 === 0 ? "dueno" : "agente",
          texto: `m${i}`,
          creadoEn: i + 1,
        });
      }
    });

    await expect(
      t.mutation(api.agente.enviarMensaje, { sesionId, texto: "Resumen de hoy" }),
    ).resolves.toMatchObject({ herramienta: "resumen_hoy" });
    expect(await contarFilas(t, "mensajesAgente")).toBe(100);
    expect(await t.query(api.agente.listarMensajes, { sesionId })).toHaveLength(100);

    await expect(
      t.mutation(api.agente.enviarMensaje, { sesionId, texto: "Otro resumen" }),
    ).rejects.toMatchObject({ data: { codigo: "LIMITE_ALCANZADO" } });
    expect(await contarFilas(t, "mensajesAgente")).toBe(100);
    expect(await t.query(api.agente.listarMensajes, { sesionId })).toHaveLength(100);
  });

  it("mantiene como máximo 50 sesiones DEMO y borra la más antigua con sus mensajes", async () => {
    const t = harness();
    await t.mutation(api.negocio.preparar, {});

    const { antiguaId, ajenaId } = await t.run(async (ctx) => {
      const negocio = await ctx.db.query("negocios").withIndex("by_modo", (q) => q.eq("modo", "demo")).unique();
      if (!negocio) throw new Error("Falta negocio demo");
      const antigua = await ctx.db.insert("sesionesAgente", {
        negocioId: negocio._id,
        modo: "demo",
        titulo: "S0",
        creadaEn: 1,
        actualizadaEn: 1,
      });
      await ctx.db.insert("mensajesAgente", {
        sesionId: antigua,
        negocioId: negocio._id,
        modo: "demo",
        rol: "dueno",
        texto: "nota vieja",
        creadoEn: 1,
      });
      for (let i = 1; i < 50; i++) {
        await ctx.db.insert("sesionesAgente", {
          negocioId: negocio._id,
          modo: "demo",
          titulo: `S${i}`,
          creadaEn: i + 1,
          actualizadaEn: i + 1,
        });
      }
      const ajena = await ctx.db.insert("sesionesAgente", {
        negocioId: negocio._id,
        modo: "live",
        titulo: "LIVE aislada",
        creadaEn: 0,
        actualizadaEn: 0,
      });
      return { antiguaId: antigua, ajenaId: ajena };
    });

    const { sesionId } = await t.mutation(api.agente.crearSesion, { titulo: "Reciente" });
    const filas = await t.run((ctx) => ctx.db.query("sesionesAgente").collect());
    const demo = filas.filter((fila) => fila.modo === "demo");
    expect(demo).toHaveLength(50);
    expect(demo.some((fila) => fila._id === antiguaId)).toBe(false);
    expect(demo.some((fila) => fila._id === sesionId)).toBe(true);
    expect(filas.some((fila) => fila._id === ajenaId)).toBe(true);
    const mensajes = await t.run((ctx) => ctx.db.query("mensajesAgente").collect());
    expect(mensajes.filter((mensaje) => mensaje.sesionId === antiguaId)).toEqual([]);
  });

  it("declara el resumen sobre los últimos 250 cobros cuando la lectura se trunca", async () => {
    const t = harness();
    await t.mutation(api.negocio.preparar, {});
    const { sesionId } = await t.mutation(api.agente.crearSesion, {});

    await sembrarCobros(t, 1, 1);
    await t.mutation(api.agente.enviarMensaje, { sesionId, texto: "Resumen de hoy" });
    const completo = await t.query(api.agente.listarMensajes, { sesionId });
    const textoCompleto = completo.at(-1)?.texto ?? "";
    expect(textoCompleto).toContain("en total");
    expect(textoCompleto).not.toContain("en los últimos 250 cobros");
    expect(completo.at(-1)?.datos).toMatchObject({ tipo: "resumen_hoy", totalCobros: 1 });

    await sembrarCobros(t, 250, 2);
    await t.mutation(api.agente.enviarMensaje, { sesionId, texto: "Resumen de hoy" });
    const truncado = await t.query(api.agente.listarMensajes, { sesionId });
    const textoTruncado = truncado.at(-1)?.texto ?? "";
    expect(textoTruncado).toContain("en los últimos 250 cobros");
    expect(textoTruncado).not.toContain("en total");
    expect(truncado.at(-1)?.datos).toMatchObject({ tipo: "resumen_hoy", totalCobros: 250 });
  });
});
