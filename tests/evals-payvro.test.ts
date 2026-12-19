import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { evaluar } from "../packages/engine/src/verificacion";
import { correrBanco, imprimir, parsearBanco, type Banco } from "../evals/payvro/correr";

const RUNNER = fileURLToPath(new URL("../evals/payvro/correr.ts", import.meta.url));
const PENDIENTES = ["discrepancia-link-pending-con-paid", "discrepancia-link-processing-con-paid"];
const ruta = new URL("../evals/payvro/banco-v0.json", import.meta.url);
const banco = parsearBanco(JSON.parse(readFileSync(ruta, "utf8")));

describe("banco de evaluación payvro v0", () => {
  const informe = correrBanco(banco, evaluar);
  it("tiene al menos 30 casos con ids únicos", () => {
    expect(informe.n).toBeGreaterThanOrEqual(30);
    expect(new Set(banco.casos.map((c) => c.id)).size).toBe(banco.casos.length);
  });
  it("cero falsas aceptaciones", () => {
    expect(informe.falsasAceptaciones.map((f) => f.id)).toEqual([]);
    expect(correrBanco(banco, evaluar, PENDIENTES).total).toBe(0);
  });
  it("la única aceptación pendiente son las 2 discrepancias con transacción PAID (decisión de Ulises)", () => {
    expect(informe.pendientes.map((f) => f.id).sort()).toEqual(PENDIENTES);
    expect(informe.discrepancias.map((d) => d.id).sort()).toEqual(PENDIENTES);
  });
  it("una discrepancia que el motor acepta cuenta como falsa aceptación, no se esconde", () => {
    const caso = banco.casos.find((c) => c.id === PENDIENTES[0])!;
    const r = correrBanco({ version: 1, casos: [caso] }, evaluar);
    expect(r.pendientes.map((f) => f.id)).toEqual([PENDIENTES[0]]);
    expect(imprimir(r).split("\n")[1]).toMatch(/^FALSAS ACEPTACIONES: 1 \(0 confirmadas \+ 1 pendientes de decisión: /);
    expect(correrBanco({ version: 1, casos: [caso] }, evaluar, [PENDIENTES[0]]).pendientes).toEqual([]);
  });
  it("CLI: sale != 0 con pendientes, 0 solo si se excusan exactamente esos ids", () => {
    const cli = (...args: string[]) => {
      try { execFileSync("node", [RUNNER, ...args], { stdio: "pipe" }); return 0; } catch (e) { return (e as { status: number }).status; }
    };
    expect(cli()).not.toBe(0);
    expect(cli("--aceptar-pendientes", PENDIENTES.join(","))).toBe(0);
    expect(cli("--aceptar-pendientes", PENDIENTES[0])).not.toBe(0);
    expect(cli("--aceptar-pendientes", `${PENDIENTES.join(",")},otro-id`)).not.toBe(0);
  });
  it("todo caso sin discrepancia coincide con su etiqueta", () => {
    expect(informe.fallos.map((f) => f.id)).toEqual([]);
  });
  it("cubre todas las clases de etiqueta", () => {
    const clases = Object.keys(informe.porClase);
    for (const c of ["coincide", "sin_pago", "error", "revisar:parcial", "revisar:duplicado", "revisar:con_propina", "revisar:monto_distinto", "revisar:destino_distinto", "revisar:metodo_no_permitido"]) expect(clases).toContain(c);
  });
  it("atrapa una falsa aceptación sembrada (el guardia puede fallar)", () => {
    const sembrado: Banco = { version: 1, casos: [{ ...banco.casos[0], id: "sembrado", etiqueta: { resultado: "sin_pago" } }] };
    const r = correrBanco(sembrado, evaluar);
    expect(r.falsasAceptaciones.map((f) => f.id)).toEqual(["sembrado"]);
  });
  it("atrapa un motor que acepta un error de monto", () => {
    const motorLaxo = () => ({ resultado: "coincide" as const, transacciones: [] });
    expect(correrBanco(banco, motorLaxo).falsasAceptaciones.length).toBeGreaterThan(0);
  });
});
