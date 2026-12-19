// Banco de evaluación v0 de PAYVRO: mide `evaluar` (packages/engine/src/verificacion.ts) contra casos etiquetados.
// Sin dependencias, sin red. CLI: `node evals/payvro/correr.ts [banco.json]` (Node >= 22.18, type stripping).
import { readFileSync } from "node:fs";
import { pathToFileURL } from "node:url";

type Json = Record<string, unknown>;
export interface Etiqueta { resultado: "coincide" | "sin_pago" | "revisar" | "error"; motivo?: string }
export interface Caso { id: string; descripcion: string; esperado: Json; evidencia: Json; etiqueta: Etiqueta; discrepancia?: boolean; nota?: string }
export interface Banco { version: number; casos: Caso[] }
export interface Obtenido { resultado: string; motivo?: string }
type Motor = (esperado: never, evidencia: never) => Obtenido;

const ESPECIALES: Record<string, number> = { NaN: NaN, Infinity: Infinity, "-Infinity": -Infinity };
const RESULTADOS = ["coincide", "sin_pago", "revisar", "error"];

/** Los números no finitos viajan como las cadenas "NaN", "Infinity" y "-Infinity" (JSON no los tiene). */
export function revivir(valor: unknown): unknown {
  if (typeof valor === "string" && valor in ESPECIALES) return ESPECIALES[valor];
  if (Array.isArray(valor)) return valor.map(revivir);
  if (valor && typeof valor === "object") return Object.fromEntries(Object.entries(valor).map(([k, v]) => [k, revivir(v)]));
  return valor;
}

export function parsearBanco(crudo: unknown): Banco {
  const b = crudo as Banco;
  if (!b || b.version !== 1 || !Array.isArray(b.casos)) throw new Error("BANCO_INVALIDO: version 1 con casos[]");
  for (const c of b.casos) {
    if (!c.id || !c.descripcion || !c.esperado || !c.evidencia || !c.etiqueta) throw new Error(`CASO_INVALIDO: ${c?.id ?? "?"}`);
    if (!RESULTADOS.includes(c.etiqueta.resultado)) throw new Error(`ETIQUETA_INVALIDA: ${c.id}`);
    if (c.etiqueta.resultado === "revisar" && !c.etiqueta.motivo && !c.discrepancia) throw new Error(`MOTIVO_FALTANTE: ${c.id}`);
    if (c.discrepancia && !c.nota) throw new Error(`NOTA_FALTANTE: ${c.id}`);
  }
  return b;
}

const clase = (e: { resultado: string; motivo?: string }) => (e.resultado === "revisar" ? `revisar:${e.motivo ?? "?"}` : e.resultado);

function obtener(motor: Motor, caso: Caso): Obtenido {
  try {
    return motor(revivir(caso.esperado) as never, revivir(caso.evidencia) as never);
  } catch (e) {
    return e instanceof RangeError ? { resultado: "error", motivo: e.message } : { resultado: "excepcion_inesperada", motivo: String(e) };
  }
}

export interface Informe {
  n: number;
  falsasAceptaciones: Array<{ id: string; esperado: string; obtenido: string }>;
  falsosRechazos: Array<{ id: string; obtenido: string }>;
  fallos: Array<{ id: string; esperado: string; obtenido: string }>;
  porClase: Record<string, { n: number; aciertos: number }>;
  discrepancias: Array<{ id: string; esperado: string; obtenido: string; nota: string }>;
}

/** Los casos con `discrepancia` se reportan aparte: no cuentan en falsas aceptaciones ni en fallos. */
export function correrBanco(banco: Banco, motor: Motor): Informe {
  const inf: Informe = { n: banco.casos.length, falsasAceptaciones: [], falsosRechazos: [], fallos: [], porClase: {}, discrepancias: [] };
  for (const caso of banco.casos) {
    const got = obtener(motor, caso);
    const esperado = clase(caso.etiqueta);
    const obtenido = clase(got);
    const acierto = caso.etiqueta.resultado === got.resultado && (caso.etiqueta.resultado !== "revisar" || !caso.etiqueta.motivo || caso.etiqueta.motivo === got.motivo);
    if (caso.discrepancia) {
      if (!acierto) inf.discrepancias.push({ id: caso.id, esperado, obtenido, nota: caso.nota ?? "" });
      continue;
    }
    const c = (inf.porClase[esperado] ??= { n: 0, aciertos: 0 });
    c.n++;
    if (acierto) { c.aciertos++; continue; }
    inf.fallos.push({ id: caso.id, esperado, obtenido });
    if (got.resultado === "coincide") inf.falsasAceptaciones.push({ id: caso.id, esperado, obtenido });
    else if (caso.etiqueta.resultado === "coincide") inf.falsosRechazos.push({ id: caso.id, obtenido });
  }
  return inf;
}

export function imprimir(inf: Informe): string {
  const l: string[] = [`Casos: ${inf.n}`];
  l.push(`FALSAS ACEPTACIONES: ${inf.falsasAceptaciones.length}${inf.falsasAceptaciones.map((f) => `\n  - ${f.id} (esperado ${f.esperado}, obtuvo ${f.obtenido})`).join("")}`);
  l.push(`Falsos rechazos: ${inf.falsosRechazos.length}${inf.falsosRechazos.map((f) => `\n  - ${f.id} (obtuvo ${f.obtenido})`).join("")}`);
  const otros = inf.fallos.filter((f) => !inf.falsasAceptaciones.some((a) => a.id === f.id) && !inf.falsosRechazos.some((a) => a.id === f.id));
  l.push(`Otros fallos de clasificación: ${otros.length}${otros.map((f) => `\n  - ${f.id} (esperado ${f.esperado}, obtuvo ${f.obtenido})`).join("")}`);
  l.push("Acierto por clase:");
  for (const [k, v] of Object.entries(inf.porClase).sort()) l.push(`  ${k.padEnd(28)} ${v.aciertos}/${v.n}`);
  l.push(`Discrepancias marcadas (fuera del conteo): ${inf.discrepancias.length}${inf.discrepancias.map((d) => `\n  - ${d.id}: etiqueta ${d.esperado}, motor ${d.obtenido}${d.obtenido === "coincide" ? " (EL MOTOR ACEPTA)" : ""}. ${d.nota}`).join("")}`);
  return l.join("\n");
}

async function main() {
  const { evaluar } = (await import(new URL("../../packages/engine/src/verificacion.ts", import.meta.url).href)) as { evaluar: Motor };
  const ruta = process.argv[2] ?? new URL("./banco-v0.json", import.meta.url);
  const inf = correrBanco(parsearBanco(JSON.parse(readFileSync(ruta, "utf8"))), evaluar);
  console.log(imprimir(inf));
  process.exitCode = inf.falsasAceptaciones.length > 0 ? 1 : 0;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) await main();
