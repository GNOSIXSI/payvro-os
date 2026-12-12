import { describe, expect, it } from "vitest";
import {
  CONCEPTO_MAX,
  MONTO_MAX_CODI_CENTAVOS,
  MONTO_MIN_CODI_CENTAVOS,
  NOMBRE_NEGOCIO_MAX,
  PROMPT_AGENTE_MAX,
  centavosDeMontoCobro,
  filtrarTextoEntrada,
  limpiarEntradaMonto,
  sanitizarTexto,
  textoLimpio,
} from "../../lib/sanitizar";

describe("sanitizarTexto", () => {
  it("quita controles, ángulos, espacios repetidos y recorta al máximo", () => {
    expect(CONCEPTO_MAX).toBe(40);
    expect(NOMBRE_NEGOCIO_MAX).toBe(40);
    expect(PROMPT_AGENTE_MAX).toBe(280);
    expect(sanitizarTexto("ho\u0000la\u0007\u007f", 40)).toBe("hola");
    expect(sanitizarTexto("linea\n\r\tpartida", 40)).toBe("lineapartida");
    expect(sanitizarTexto("<script>alert(1)</script>", 40)).toBe("scriptalert(1)/script");
    expect(sanitizarTexto("  hola    mundo  ", 40)).toBe("hola mundo");
    expect(sanitizarTexto("a".repeat(50), CONCEPTO_MAX)).toBe("a".repeat(40));
    expect(textoLimpio(`  ${"b".repeat(41)}  `)).toHaveLength(41);
  });
});

describe("montos CoDi", () => {
  it("acepta $0.01 y $50,000.00 y rechaza negativos, letras y $50,000.01", () => {
    expect(MONTO_MIN_CODI_CENTAVOS).toBe(1);
    expect(MONTO_MAX_CODI_CENTAVOS).toBe(5_000_000);
    expect(limpiarEntradaMonto("$50,000.01")).toBe("50000.01");
    expect(limpiarEntradaMonto("12abc.3.99x")).toBe("12.39");
    expect(limpiarEntradaMonto("-0.5")).toBe("0.5");
    expect(centavosDeMontoCobro("$0.01")).toBe(1);
    expect(centavosDeMontoCobro("0.01")).toBe(1);
    expect(centavosDeMontoCobro("50000")).toBe(5_000_000);
    expect(centavosDeMontoCobro("50,000.00")).toBe(5_000_000);
    expect(centavosDeMontoCobro("$50,000.01")).toBeNull();
    expect(centavosDeMontoCobro("50000.01")).toBeNull();
    expect(centavosDeMontoCobro("-1")).toBeNull();
    expect(centavosDeMontoCobro("abc")).toBeNull();
    expect(centavosDeMontoCobro("0")).toBeNull();
    expect(centavosDeMontoCobro("0.00")).toBeNull();
    expect(filtrarTextoEntrada("  hola   <b>mundo</b> ", 40)).toBe("hola bmundo/b ");
  });
});
