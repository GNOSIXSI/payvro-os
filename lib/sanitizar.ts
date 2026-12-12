export const CONCEPTO_MAX = 40;
export const NOMBRE_NEGOCIO_MAX = 40;
export const PROMPT_AGENTE_MAX = 280;
export const MONTO_MIN_CODI_CENTAVOS = 1;
export const MONTO_MAX_CODI_CENTAVOS = 5_000_000;

const CONTROLES = /[\u0000-\u001f\u007f]/g;

export function textoLimpio(valor: string): string {
  return valor.replace(CONTROLES, "").replace(/[<>]/g, "").replace(/\s+/g, " ").trim();
}

export function sanitizarTexto(valor: string, maxLen: number): string {
  const limpio = textoLimpio(valor);
  if (maxLen < 1) return "";
  return limpio.length > maxLen ? limpio.slice(0, maxLen) : limpio;
}

export function filtrarTextoEntrada(valor: string, maxLen: number): string {
  const sinRuido = valor.replace(CONTROLES, "").replace(/[<>]/g, "").replace(/[^\S\n]{2,}/g, " ").replace(/^\s+/, "");
  if (maxLen < 1) return "";
  return sinRuido.length > maxLen ? sinRuido.slice(0, maxLen) : sinRuido;
}

export function limpiarEntradaMonto(crudo: string): string {
  let salida = "";
  let punto = false;
  let decimales = 0;
  for (const caracter of crudo) {
    if (caracter >= "0" && caracter <= "9") {
      if (punto && decimales >= 2) continue;
      if (punto) decimales += 1;
      salida += caracter;
      continue;
    }
    if (caracter === "." && !punto) {
      punto = true;
      salida += caracter;
    }
  }
  return salida;
}

function centavosDeLimpio(limpio: string): number | null {
  if (!/^\d+(\.\d{0,2})?$/.test(limpio)) return null;
  const [enteros = "0", decimales = ""] = limpio.split(".");
  if (enteros.length > 8) return null;
  let centavos = 0;
  const digitos = `${enteros}${decimales.padEnd(2, "0")}`;
  for (const caracter of digitos) {
    centavos = centavos * 10 + (caracter.charCodeAt(0) - 48);
    if (!Number.isSafeInteger(centavos)) return null;
  }
  return centavos;
}

export function centavosDeMontoCobro(crudo: string): number | null {
  if (crudo.includes("-")) return null;
  const centavos = centavosDeLimpio(limpiarEntradaMonto(crudo));
  if (centavos === null) return null;
  if (centavos < MONTO_MIN_CODI_CENTAVOS || centavos > MONTO_MAX_CODI_CENTAVOS) return null;
  return centavos;
}

export type MotivoMonto = "bajo" | "alto";

export function motivoMontoCobro(crudo: string): MotivoMonto | null {
  if (crudo.includes("-")) return "bajo";
  const limpio = limpiarEntradaMonto(crudo);
  if (limpio === "" || limpio === ".") return null;
  const centavos = centavosDeLimpio(limpio);
  if (centavos === null) return "alto";
  if (centavos < MONTO_MIN_CODI_CENTAVOS) return "bajo";
  if (centavos > MONTO_MAX_CODI_CENTAVOS) return "alto";
  return null;
}
