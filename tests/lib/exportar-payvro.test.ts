import { describe, expect, it } from "vitest";
import {
  construirHtmlCortePdf,
  construirHtmlReciboPdf,
  escaparHtml,
  folioFormateado,
  generarEnlaceWhatsApp,
  generarTextoResumenCobro,
} from "@/lib/exportar-payvro";

describe("exportar-payvro", () => {
  it("formatea folio y arma enlace real de WhatsApp con monto y link", () => {
    expect(folioFormateado(42)).toBe("#0042");
    const url = generarEnlaceWhatsApp({
      publicId: "cob_0042",
      folio: 42,
      concepto: "Consulta dental",
      montoCentavos: 45000,
      estadoEtiqueta: "Esperando pago",
      url: "https://payvro-os.vercel.app/pagar/cob_0042",
    });
    expect(url.startsWith("https://wa.me/?text=")).toBe(true);
    const decodificado = decodeURIComponent(url.slice("https://wa.me/?text=".length));
    expect(decodificado).toContain("#0042");
    expect(decodificado).toContain("Consulta dental");
    expect(decodificado).toContain("450");
    expect(decodificado).toContain("https://payvro-os.vercel.app/pagar/cob_0042");
  });

  it("genera resumen textual limpio del cobro", () => {
    const txt = generarTextoResumenCobro({
      publicId: "cob_0007",
      folio: 7,
      concepto: "Taller UX",
      montoCentavos: 125000,
      estadoEtiqueta: "Liberado",
      url: "https://payvro-os.vercel.app/pagar/cob_0007",
    });
    expect(txt).toContain("Cobro PAYVRO #0007");
    expect(txt).toContain("Taller UX");
    expect(txt).toContain("Liberado");
  });

  it("escapa HTML malicioso en recibo y corte PDF con marca PAYVRO", () => {
    expect(escaparHtml(`<script>alert("x")</script>`)).toBe("&lt;script&gt;alert(&quot;x&quot;)&lt;/script&gt;");
    const html = construirHtmlReciboPdf({
      publicId: "cob_xss",
      folio: 9,
      concepto: `<img src=x onerror=alert(1)>`,
      montoCentavos: 10000,
      estadoEtiqueta: "Liberado",
      qrValor: "codi://demo",
    });
    expect(html).toContain("PAYVRO");
    expect(html).toContain("Hecho en México");
    expect(html).not.toContain("<img src=x");
    expect(html).toContain("&lt;img src=x onerror=alert(1)&gt;");

    const corte = construirHtmlCortePdf(
      [
        {
          folio: 9,
          concepto: `<b>Curso</b>`,
          montoCentavos: 10000,
          estadoEtiqueta: "Liberado",
          creadoEn: 1_765_500_000_000,
        },
      ],
      "Liberado",
    );
    expect(corte).toContain("Reporte de cobros CoDi");
    expect(corte).not.toContain("<b>Curso</b>");
    expect(corte).toContain("&lt;b&gt;Curso&lt;/b&gt;");
  });
});
