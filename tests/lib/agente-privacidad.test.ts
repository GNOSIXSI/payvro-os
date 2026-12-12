import { describe, expect, it } from "vitest";
import {
  anonimizarParaProveedor,
  construirPromptSistemaAgente,
  limpiarRespuestaProveedor,
  restaurarNombreNegocio,
  validarUrlProveedor,
} from "../../lib/agente-privacidad";

describe("lib/agente-privacidad", () => {
  it("anonimiza correos, CLABE, teléfonos, credenciales y nombre del negocio antes de salir al proveedor", () => {
    const entrada =
      "Cliente Ana (ana@clinica.mx) tel 55 1234 5678 pagó a CLABE 012180001234567890 para Clínica Roma con sk_live_abcdef1234567890";
    const anon = anonimizarParaProveedor(entrada, "Clínica Roma");

    expect(anon).not.toContain("ana@clinica.mx");
    expect(anon).not.toContain("012180001234567890");
    expect(anon).not.toContain("1234 5678");
    expect(anon).not.toContain("sk_live_");
    expect(anon).not.toContain("Clínica Roma");
    expect(anon).toContain("[CORREO]");
    expect(anon).toContain("[CLABE]");
    expect(anon).toContain("[TELEFONO]");
    expect(anon).toContain("[CREDENCIAL]");
    expect(anon).toContain("[NEGOCIO]");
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
