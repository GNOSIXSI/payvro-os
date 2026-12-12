import { describe, expect, it } from "vitest";
import {
  anonimizarParaProveedor,
  construirPromptSistemaAgente,
  esClabeValida,
  limpiarRespuestaProveedor,
  restaurarNombreNegocio,
  validarUrlProveedor,
} from "../../lib/agente-privacidad";

describe("lib/agente-privacidad", () => {
  it("valida dígito verificador CLABE de Banxico y evita falsos positivos", () => {
    expect(esClabeValida("032180000118359719")).toBe(true);
    expect(esClabeValida("032180000118359710")).toBe(false);
    expect(esClabeValida("12345")).toBe(false);
  });

  it("anonimiza correos, CLABE válida, teléfonos, credenciales y nombre del negocio sin romper subcadenas", () => {
    const tokenFalso = ["sk", "live", "ejemplo1234567890"].join("_");
    const entrada =
      `Cliente Ana (ana@clinica.mx) tel 55 1234 5678 pagó a CLABE 032180000118359719 para Roma con ${tokenFalso} (no Chroma)`;
    const anon = anonimizarParaProveedor(entrada, "Roma");

    expect(anon).not.toContain("ana@clinica.mx");
    expect(anon).not.toContain("032180000118359719");
    expect(anon).not.toContain("1234 5678");
    expect(anon).not.toContain(tokenFalso);
    expect(anon).toContain("[CORREO]");
    expect(anon).toContain("[CLABE]");
    expect(anon).toContain("[TELEFONO]");
    expect(anon).toContain("[CREDENCIAL]");
    expect(anon).toContain("para [NEGOCIO]");
    expect(anon).toContain("(no Chroma)");
  });

  it("restaura únicamente el nombre del negocio sin reintroducir otros datos", () => {
    const salida = restaurarNombreNegocio("Hoy en [NEGOCIO] llevas $1,250 MXN verificados.", "Taller Norte");
    expect(salida).toBe("Hoy en Taller Norte llevas $1,250 MXN verificados.");
  });

  it("rechaza URLs no HTTPS o hosts privados (guardia SSRF) y acepta OpenRouter HTTPS", () => {
    expect(validarUrlProveedor()).toBe("https://openrouter.ai/api/v1");
    expect(validarUrlProveedor("https://openrouter.ai/api/v1/")).toBe("https://openrouter.ai/api/v1");
    expect(validarUrlProveedor("http://openrouter.ai/api/v1")).toBeNull();
    expect(validarUrlProveedor("https://127.0.0.1/v1")).toBeNull();
    expect(validarUrlProveedor("https://169.254.169.254/latest")).toBeNull();
    expect(validarUrlProveedor("https://localhost:8080")).toBeNull();
  });

  it("limpia bloques de código y recorta respuestas largas del LLM", () => {
    const crudo = "Resumen listo ```json\n{\"a\":1}\n``` " + "x".repeat(700);
    const limpio = limpiarRespuestaProveedor(crudo);
    expect(limpio).not.toContain("```");
    expect(limpio.length).toBeLessThanOrEqual(600);
  });

  it("mantiene el system prompt en español y sin jerga interna", () => {
    const prompt = construirPromptSistemaAgente();
    expect(prompt).toContain("PAYVRO");
    expect(prompt).toContain("CoDi");
    expect(prompt).not.toMatch(/convex/i);
  });
});
