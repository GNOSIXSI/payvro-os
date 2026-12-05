import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { convexTest } from "convex-test";
import { makeFunctionReference } from "convex/server";
import { api } from "../../convex/_generated/api";
import schema from "../../convex/schema";

const modules = import.meta.glob("../../convex/**/*.ts");
const harness = () => convexTest(schema, modules);
const pausar = makeFunctionReference<"mutation", { pausados: boolean }, { ok: boolean }>("negocio:pausarCobros");
const terminarTrabajos = (t: ReturnType<typeof harness>) => t.finishAllScheduledFunctions(vi.runAllTimers);
const entrada = (n: number) => ({ concepto: "Pedido de ejemplo", montoCentavos: 100, claveIdempotencia: `pausa-ejemplo-${String(n).padStart(8, "0")}` });

beforeEach(() => {
  vi.useFakeTimers();
  vi.setSystemTime(new Date("2026-12-04T12:00:00.000Z"));
  vi.stubEnv("PAYVRO_MODE", "demo");
});
afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllEnvs();
});

describe("interruptor de pausa de cobros", () => {
  it("pausa la creación y el reintento, deja intacta la verificación de un cobro ya pagado y se puede reanudar", async () => {
    const t = harness();
    const previo = await t.mutation(api.cobros.crear, entrada(1));
    const sinIntento = await t.mutation(api.cobros.crear, entrada(2));
    expect(sinIntento.estado).toBe("borrador");
    await terminarTrabajos(t);
    // Make `sinIntento` retryable: its only intento failed and the cobro is back to borrador.
    await t.run(async (ctx) => {
      const cobro = await ctx.db.query("cobros").withIndex("by_publicId", (q) => q.eq("publicId", sinIntento.publicId)).unique();
      if (!cobro?.intentoActivoId) throw new Error("Fixture sin intento");
      await ctx.db.patch(cobro.intentoActivoId, { estado: "fallido" });
      await ctx.db.patch(cobro._id, { estado: "borrador" });
    });

    await expect(t.mutation(pausar, { pausados: true })).resolves.toEqual({ ok: true });
    await expect(t.query(api.negocio.obtener, {})).resolves.toMatchObject({ cobrosPausados: true });
    await expect(t.mutation(api.cobros.crear, entrada(3))).rejects.toMatchObject({ data: { codigo: "COBROS_PAUSADOS" } });
    await expect(t.mutation(api.cobros.reintentar, { publicId: sinIntento.publicId, claveIdempotencia: "reintento-ejemplo-001" }))
      .rejects.toMatchObject({ data: { codigo: "COBROS_PAUSADOS" } });
    // An idempotent replay of a cobro created before the pause still answers.
    await expect(t.mutation(api.cobros.crear, entrada(1))).resolves.toMatchObject({ publicId: previo.publicId });
    // Verification of a cobro that already exists keeps working while paused.
    await t.mutation(api.demo.simularPago, { publicId: previo.publicId, variante: "exacto" });
    await terminarTrabajos(t);
    await expect(t.query(api.cobros.obtener, { publicId: previo.publicId })).resolves.toMatchObject({ estado: "liberado" });

    await expect(t.mutation(pausar, { pausados: false })).resolves.toEqual({ ok: true });
    await expect(t.mutation(api.cobros.crear, entrada(3))).resolves.toMatchObject({ estado: "borrador" });
    await expect(t.mutation(api.cobros.reintentar, { publicId: sinIntento.publicId, claveIdempotencia: "reintento-ejemplo-001" }))
      .resolves.toMatchObject({ estado: "reservado" });
  });

  it("deja una entrada en la bitácora por cada cambio y ninguna si no cambia nada", async () => {
    const t = harness();
    await t.mutation(api.cobros.crear, entrada(1));
    await t.mutation(pausar, { pausados: true });
    await t.mutation(pausar, { pausados: true });
    await t.mutation(pausar, { pausados: false });
    const filas = await t.run(async (ctx) => (await ctx.db.query("bitacora").collect()).filter((f) => f.tipo === "cobros.pausados"));
    expect(filas.map((f) => f.detalle)).toEqual([{ pausados: true }, { pausados: false }]);
  });
});
