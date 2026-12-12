import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { convexTest } from "convex-test";
import { makeFunctionReference } from "convex/server";
import { api, internal } from "../../convex/_generated/api";
import schema from "../../convex/schema";
import * as cobros from "../../convex/cobros";
import * as negocio from "../../convex/negocio";
import * as panel from "../../convex/panel";
import { cuentaListaVigente, esperaExpiracionCuentaMs } from "../../lib/negocio-opciones";

const correo = "dueno@example.invalid";
const perfil: { nombre: string; giro: "social"; colorMarca: "#076B76" } = { nombre: "Negocio de ejemplo", giro: "social", colorMarca: "#076B76" };
const crear = { concepto: "Pedido de ejemplo", montoCentavos: 100, claveIdempotencia: "pedido-live-000001" };
const publicId = `cob_${"0".repeat(25)}1`;
const paginationOpts = { cursor: null, numItems: 5 };
const modules = import.meta.glob<Record<string, { isInternal?: boolean; isMutation?: boolean }>>("../../convex/**/*.ts");
const instalar = makeFunctionReference<"mutation", typeof perfil, { creado: boolean }>("instalacion:instalarLive");
const harness = () => convexTest(schema, modules);
const autorizado = (t: ReturnType<typeof harness>) => t.withIdentity({ email: correo, emailVerified: true });

beforeEach(() => {
  vi.stubEnv("PAYVRO_MODE", "live");
  vi.stubEnv("PAYVRO_OWNER_EMAILS", correo);
  vi.stubEnv("PEY_API_KEY", undefined);
  vi.stubEnv("PEY_BANK_ACCOUNT_ID", undefined);
});
afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
  vi.useRealTimers();
});

describe("alta administrativa", () => {
  it("instala una sola vez y exige comprobar la cuenta LIVE antes de reservar, incluso con configuración pey", async () => {
    vi.stubEnv("PEY_API_KEY", "pey-fixture-no-network");
    vi.stubEnv("PEY_BANK_ACCOUNT_ID", "01BBBBBBBBBBBBBBBBBBBBBBBB");
    const fetcher = vi.fn(async () => { throw new Error("Esta prueba no contacta a pey"); });
    vi.stubGlobal("fetch", fetcher);
    // Observe reservations before the scheduled provider action can run, even under a mutant.
    vi.useFakeTimers();
    const t = harness();
    expect(await t.mutation(instalar, perfil)).toEqual({ creado: true });
    const dueno = autorizado(t);
    await expect(dueno.query(api.negocio.obtener, {})).resolves.toMatchObject({ ...perfil, cuentaLista: false });
    await expect(dueno.mutation(api.cobros.crear, crear)).rejects.toMatchObject({ data: { codigo: "CUENTA_NO_ACTIVA" } });
    expect(await t.run(async (ctx) => [await ctx.db.query("cobros").first(), await ctx.db.query("intentos").first()])).toEqual([null, null]);

    const instalado = await t.run((ctx) => ctx.db.query("negocios").withIndex("by_modo", (q) => q.eq("modo", "live")).unique());
    if (!instalado) throw new Error("Falta el negocio instalado");
    await t.mutation(internal.motor.cuenta.guardarEstado, { negocioId: instalado._id, estado: "ACTIVE" });
    expect(await t.mutation(instalar, { ...perfil, nombre: "Otro perfil de ejemplo" })).toEqual({ creado: false });
    expect(await t.run((ctx) => ctx.db.query("negocios").take(2))).toEqual([
      expect.objectContaining({ _id: instalado._id, ...perfil, modo: "live", folioSiguiente: 1, seqBitacora: 0 }),
    ]);
    const primerCobro = await dueno.mutation(api.cobros.crear, crear);
    expect(primerCobro).toMatchObject({ folio: 1, estado: "borrador" });
    await expect(dueno.query(api.cobros.obtener, { publicId: primerCobro.publicId })).resolves.toMatchObject({
      estado: "borrador", intentoActivo: { estado: "reservado", tipo: "qr" },
    });
    expect(fetcher).not.toHaveBeenCalled();
  });

  it("es una mutación interna, no acepta destino y rechaza nombres inválidos", async () => {
    const t = harness();
    // convex-test can invoke internal functions; registration owns the visibility boundary.
    const registro = (await modules["../../convex/instalacion.ts"]?.())?.instalarLive;
    expect(registro?.isMutation).toBe(true);
    expect(registro?.isInternal).toBe(true);
    await expect(t.mutation(instalar, { ...perfil, nombre: "   " })).rejects.toMatchObject({ data: { codigo: "TRANSICION_INVALIDA" } });
    await expect(t.mutation(instalar, { ...perfil, nombre: "x".repeat(41) })).rejects.toMatchObject({ data: { codigo: "TRANSICION_INVALIDA" } });
    const conDestino = { ...perfil, bankAccountId: "destino-sintetico" };
    await expect(t.mutation(instalar, conDestino)).rejects.toThrow(/bankAccountId/);
    expect(await t.run((ctx) => ctx.db.query("negocios").first())).toBeNull();
  });

  it("no instala fuera de LIVE ni encima de un negocio DEMO", async () => {
    const t = harness();
    vi.stubEnv("PAYVRO_MODE", "demo");
    await expect(t.mutation(instalar, perfil)).rejects.toMatchObject({ data: { codigo: "MODO_INVALIDO" } });
    expect(await t.run((ctx) => ctx.db.query("negocios").first())).toBeNull();
    await t.mutation(api.negocio.preparar, {});
    vi.stubEnv("PAYVRO_MODE", "live");
    await expect(t.mutation(instalar, perfil)).rejects.toMatchObject({ data: { codigo: "MODO_INVALIDO" } });
    expect(await t.run((ctx) => ctx.db.query("negocios").take(2))).toEqual([expect.objectContaining({ modo: "demo" })]);
  });
});

const funciones = {
  cobros: {
    crear: (t) => t.mutation(api.cobros.crear, crear),
    listar: (t) => t.query(api.cobros.listar, { paginationOpts }),
    obtener: (t) => t.query(api.cobros.obtener, { publicId }),
    resumenDelDia: (t) => t.query(api.cobros.resumenDelDia, {}),
    cancelar: (t) => t.mutation(api.cobros.cancelar, { publicId, claveIdempotencia: crear.claveIdempotencia }),
    reintentar: (t) => t.mutation(api.cobros.reintentar, { publicId, claveIdempotencia: crear.claveIdempotencia }),
  },
  negocio: {
    obtener: (t) => t.query(api.negocio.obtener, {}),
    actualizarPerfil: (t) => t.mutation(api.negocio.actualizarPerfil, perfil),
    pausarCobros: (t) => t.mutation(api.negocio.pausarCobros, { pausados: true }),
    preparar: (t) => t.mutation(api.negocio.preparar, {}),
  },
  panel: { bitacora: (t) => t.query(api.panel.bitacora, { paginationOpts }) },
} satisfies Record<string, Record<string, (t: ReturnType<typeof harness>) => Promise<unknown>>>;

it("cubre toda la superficie registrada de dueño", () => {
  for (const [modulo, exports] of Object.entries({ cobros, negocio, panel })) {
    const publica = Object.entries(exports).filter(([, valor]) => "isPublic" in valor && valor.isPublic);
    expect(Object.keys(funciones[modulo as keyof typeof funciones]).sort()).toEqual(publica.map(([nombre]) => nombre).sort());
  }
});

it("niega todas las funciones de dueño sin sesión, sin permiso o sin verificación", async () => {
  const t = harness();
  await t.mutation(instalar, perfil);
  const ajeno = t.withIdentity({ email: "visitante@example.invalid", emailVerified: true });
  const noVerificado = t.withIdentity({ email: correo, emailVerified: false });
  for (const [modulo, registro] of Object.entries(funciones)) {
    for (const [nombre, llamar] of Object.entries(registro)) {
      for (const [identidad, cliente] of Object.entries({ anonimo: t, ajeno, noVerificado })) {
        await expect(llamar(cliente), `${modulo}:${nombre} · ${identidad}`).rejects.toMatchObject({ data: { codigo: "NO_AUTORIZADO" } });
      }
    }
  }
  expect(await t.query(api.publico.instalacion, {})).toEqual({ modo: "live" });
  expect(await t.query(api.publico.cobro, { publicId })).toBeNull();
});

describe("cuentaLista en LIVE", () => {
  const veinticuatroHorasMs = 24 * 60 * 60 * 1000;
  const cuentaUlid = "01BBBBBBBBBBBBBBBBBBBBBBBB";

  it("refleja true en negocio.obtener cuando la cuenta LIVE está activa o ligada a la llave con revisión fresca", async () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-11-14T12:00:00.000Z"));
    vi.stubEnv("PEY_API_KEY", "pey-fixture-no-network");
    const t = harness();
    await t.mutation(instalar, perfil);
    const dueno = autorizado(t);
    const instalado = await t.run((ctx) => ctx.db.query("negocios").withIndex("by_modo", (q) => q.eq("modo", "live")).unique());
    if (!instalado) throw new Error("Falta el negocio instalado");

    // 1) Con PEY_BANK_ACCOUNT_ID válido y estado ACTIVE fresco (incluye límite exacto de 24h)
    vi.stubEnv("PEY_BANK_ACCOUNT_ID", cuentaUlid);
    await t.mutation(internal.motor.cuenta.guardarEstado, { negocioId: instalado._id, estado: "ACTIVE" });
    const revisadaActiva = (await t.run((ctx) => ctx.db.get(instalado._id)))?.cuentaRevisadaEn;
    expect(revisadaActiva).toBeTypeOf("number");
    await expect(dueno.query(api.negocio.obtener, {})).resolves.toMatchObject({
      modo: "live",
      cuentaLista: true,
      cuentaVigenciaHasta: revisadaActiva! + veinticuatroHorasMs,
    });

    await t.run((ctx) => ctx.db.patch(instalado._id, { cuentaRevisadaEn: Date.now() - veinticuatroHorasMs }));
    await expect(dueno.query(api.negocio.obtener, {})).resolves.toMatchObject({ modo: "live", cuentaLista: true });

    // 2) Sin PEY_BANK_ACCOUNT_ID y estado CUENTA_DE_LA_LLAVE fresco
    vi.stubEnv("PEY_BANK_ACCOUNT_ID", undefined);
    await t.mutation(internal.motor.cuenta.guardarEstado, { negocioId: instalado._id, estado: "CUENTA_DE_LA_LLAVE" });
    const revisadaLlave = (await t.run((ctx) => ctx.db.get(instalado._id)))?.cuentaRevisadaEn;
    expect(revisadaLlave).toBeTypeOf("number");
    const vigenteLlave = await dueno.query(api.negocio.obtener, {});
    expect(vigenteLlave).toMatchObject({
      modo: "live",
      cuentaLista: true,
      cuentaVigenciaHasta: revisadaLlave! + veinticuatroHorasMs,
    });

    // 3) Un panel abierto sin escrituras en Convex caduca localmente al pasar cuentaVigenciaHasta
    const snapshot = vigenteLlave as { cuentaLista: boolean; cuentaVigenciaHasta?: number };
    expect(cuentaListaVigente(snapshot.cuentaLista, snapshot.cuentaVigenciaHasta, revisadaLlave!)).toBe(true);
    expect(esperaExpiracionCuentaMs(snapshot.cuentaLista, snapshot.cuentaVigenciaHasta, revisadaLlave!)).toBe(veinticuatroHorasMs + 1);
    expect(cuentaListaVigente(snapshot.cuentaLista, snapshot.cuentaVigenciaHasta, snapshot.cuentaVigenciaHasta!)).toBe(true);
    expect(cuentaListaVigente(snapshot.cuentaLista, snapshot.cuentaVigenciaHasta, snapshot.cuentaVigenciaHasta! + 1)).toBe(false);
    expect(esperaExpiracionCuentaMs(snapshot.cuentaLista, snapshot.cuentaVigenciaHasta, snapshot.cuentaVigenciaHasta! + 1)).toBe(0);
    expect(esperaExpiracionCuentaMs(true, undefined, Date.now())).toBeNull();
    expect(cuentaListaVigente(true, undefined, Date.now())).toBe(true);
  });

  it("mantiene false en negocio.obtener cuando la revisión falta, venció, es futura, inactiva o no coincide con la configuración", async () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-11-14T12:00:00.000Z"));
    vi.stubEnv("PEY_API_KEY", "pey-fixture-no-network");
    vi.stubEnv("PEY_BANK_ACCOUNT_ID", cuentaUlid);
    const t = harness();
    await t.mutation(instalar, perfil);
    const dueno = autorizado(t);
    const instalado = await t.run((ctx) => ctx.db.query("negocios").withIndex("by_modo", (q) => q.eq("modo", "live")).unique());
    if (!instalado) throw new Error("Falta el negocio instalado");

    // Sin revisar
    const sinRevisar = await dueno.query(api.negocio.obtener, {});
    expect(sinRevisar).toMatchObject({ cuentaLista: false });
    expect(sinRevisar.cuentaVigenciaHasta).toBeUndefined();

    // Vencida (24h + 1ms)
    await t.run((ctx) => ctx.db.patch(instalado._id, { estadoCuentaPey: "ACTIVE", cuentaRevisadaEn: Date.now() - veinticuatroHorasMs - 1 }));
    await expect(dueno.query(api.negocio.obtener, {})).resolves.toMatchObject({ cuentaLista: false });

    // Marca futura
    await t.run((ctx) => ctx.db.patch(instalado._id, { estadoCuentaPey: "ACTIVE", cuentaRevisadaEn: Date.now() + 1 }));
    await expect(dueno.query(api.negocio.obtener, {})).resolves.toMatchObject({ cuentaLista: false });

    // Estados inactivos con marca fresca
    for (const estado of ["PENDING", "PROCESSING", "ERROR", "CONFIGURACION_AUSENTE", "NO_DISPONIBLE"] as const) {
      await t.mutation(internal.motor.cuenta.guardarEstado, { negocioId: instalado._id, estado });
      await expect(dueno.query(api.negocio.obtener, {}), estado).resolves.toMatchObject({ cuentaLista: false });
    }

    // Desajuste entre configuración y estado guardado (ACTIVE sin id, o CUENTA_DE_LA_LLAVE con id)
    await t.mutation(internal.motor.cuenta.guardarEstado, { negocioId: instalado._id, estado: "CUENTA_DE_LA_LLAVE" });
    await expect(dueno.query(api.negocio.obtener, {})).resolves.toMatchObject({ cuentaLista: false });

    vi.stubEnv("PEY_BANK_ACCOUNT_ID", undefined);
    await t.mutation(internal.motor.cuenta.guardarEstado, { negocioId: instalado._id, estado: "ACTIVE" });
    await expect(dueno.query(api.negocio.obtener, {})).resolves.toMatchObject({ cuentaLista: false });

    // Falta PEY_API_KEY aun con estado y fecha frescos
    vi.stubEnv("PEY_BANK_ACCOUNT_ID", cuentaUlid);
    vi.stubEnv("PEY_API_KEY", "");
    await expect(dueno.query(api.negocio.obtener, {})).resolves.toMatchObject({ cuentaLista: false });

    // PEY_BANK_ACCOUNT_ID mal formado no rompe la consulta, responde cuentaLista: false
    vi.stubEnv("PEY_API_KEY", "pey-fixture-no-network");
    vi.stubEnv("PEY_BANK_ACCOUNT_ID", "not-a-ulid");
    await expect(dueno.query(api.negocio.obtener, {})).resolves.toMatchObject({ cuentaLista: false });
  });
});
