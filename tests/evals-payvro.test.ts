import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { evaluar } from "../packages/engine/src/verificacion";
import { correrBanco, parsearBanco, type Banco } from "../evals/payvro/correr";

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
