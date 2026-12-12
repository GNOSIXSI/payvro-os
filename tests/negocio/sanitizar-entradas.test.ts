import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { convexTest } from "convex-test";
import { api } from "../../convex/_generated/api";
import schema from "../../convex/schema";

const modules = import.meta.glob("../../convex/**/*.ts");
const harness = () => convexTest(schema, modules);

beforeEach(() => {
  vi.useFakeTimers();
  vi.setSystemTime(new Date("2026-12-12T12:00:00.000Z"));
  vi.stubEnv("PAYVRO_MODE", "demo");
});

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllEnvs();
});

describe("entradas sanitizadas", () => {
  it("guarda el concepto limpio, rechaza más de 40 caracteres y el tope CoDi en QR", async () => {
    const t = harness();
    await expect(
      t.mutation(api.cobros.crear, {
        concepto: "x".repeat(41),
        montoCentavos: 100,
        claveIdempotencia: "concepto-largo-00001",
      }),
    ).rejects.toMatchObject({ data: { codigo: "MONTO_INVALIDO" } });

    await expect(
      t.mutation(api.cobros.crear, {
        concepto: "Pedido de ejemplo",
        montoCentavos: 5_000_001,
        claveIdempotencia: "monto-sobre-codi-001",
        tipo: "qr",
      }),
    ).rejects.toMatchObject({ data: { codigo: "MONTO_INVALIDO" } });

    const creado = await t.mutation(api.cobros.crear, {
      concepto: "  Consulta   <b>dental</b>  ",
      montoCentavos: 5_000_000,
      claveIdempotencia: "concepto-limpio-0001",
    });
    await expect(t.query(api.cobros.obtener, { publicId: creado.publicId })).resolves.toMatchObject({
      concepto: "Consulta bdental/b",
      montoCentavos: 5_000_000,
    });

    const enlace = await t.mutation(api.cobros.crear, {
      concepto: "Pedido de ejemplo",
      montoCentavos: 5_000_001,
      tipo: "link",
      claveIdempotencia: "link-sobre-codi-0001",
    });
    expect(enlace.estado).toBe("borrador");
  });

  it("guarda el nombre del negocio sin ángulos ni espacios de más", async () => {
    const t = harness();
    await t.mutation(api.negocio.preparar, {});
    await expect(
      t.mutation(api.negocio.actualizarPerfil, {
        nombre: "n".repeat(41),
        giro: "tienda",
        colorMarca: "#076B76",
      }),
    ).rejects.toMatchObject({ data: { codigo: "TRANSICION_INVALIDA" } });

    await t.mutation(api.negocio.actualizarPerfil, {
      nombre: "  Dulces   <Ana>  ",
      giro: "tienda",
      colorMarca: "#076B76",
    });
    await expect(t.query(api.negocio.obtener, {})).resolves.toMatchObject({ nombre: "Dulces Ana" });
  });

  it("recorta el prompt del agente a 280 y el concepto del borrador a 40", async () => {
    const t = harness();
    await t.mutation(api.negocio.preparar, {});
    const { sesionId } = await t.mutation(api.agente.crearSesion, {});

    await expect(
      t.mutation(api.agente.enviarMensaje, { sesionId, texto: "x".repeat(281) }),
    ).rejects.toMatchObject({ data: { codigo: "TRANSICION_INVALIDA" } });

    await t.mutation(api.agente.enviarMensaje, { sesionId, texto: "  Resumen   de <hoy>  " });
    const mensajes = await t.query(api.agente.listarMensajes, { sesionId });
    expect(mensajes[0]?.texto).toBe("Resumen de hoy");

    const { sesionId: borradorId } = await t.mutation(api.agente.crearSesion, {});
    await t.mutation(api.agente.enviarMensaje, {
      sesionId: borradorId,
      texto: `Prepara cobro de $10 por ${"a".repeat(50)}`,
    });
    const respuesta = await t.query(api.agente.listarMensajes, { sesionId: borradorId });
    const datos = respuesta[1]?.datos;
    expect(datos).toMatchObject({ tipo: "borrador_cobro", valido: true });
    if (datos && datos.tipo === "borrador_cobro") {
      expect(datos.concepto.length).toBeLessThanOrEqual(40);
      expect(datos.concepto).toBe("a".repeat(40));
    }
  });
});
