import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { CtaPrincipal } from "../../components/landing-home";
import manifest from "../../app/manifest";
import robots from "../../app/robots";
import sitemap from "../../app/sitemap";
import {
  PALABRAS_CLAVE,
  PREGUNTAS,
  documentosJsonLd,
  resolverMetadataBase,
  serializarJsonLd,
} from "../../lib/seo";

const ORIGEN = "https://payvro-os.vercel.app";
const previa = process.env.NEXT_PUBLIC_APP_URL;

const PROHIBIDO = [
  /\/home\/[a-z_][a-z0-9_-]*\//i,
  /[A-Za-z]:(\\|\/)+Users(\\|\/)/i,
  /(^|[\s"'`(/~])encargos\//i,
  /claude\.ai\/code/i,
  /Co-Authored-By/i,
  /generated with/i,
  /Payvro Cloud/i,
  /hackat[oó]n/i,
  /jurado/i,
];

function texto(ruta: string) {
  return readFileSync(resolve(ruta), "utf8");
}

function reglas() {
  const declaradas = robots().rules;
  const lista = Array.isArray(declaradas) ? declaradas : [declaradas];
  const regla = lista[0];
  if (!regla) throw new Error("robots sin reglas");
  return regla;
}

function comoLista(valor: string | string[] | undefined) {
  if (valor === undefined) return [];
  return Array.isArray(valor) ? valor : [valor];
}

afterEach(() => {
  if (previa === undefined) delete process.env.NEXT_PUBLIC_APP_URL;
  else process.env.NEXT_PUBLIC_APP_URL = previa;
});

describe("resolverMetadataBase", () => {
  it("cae en el origen público cuando la variable falta o no es una URL http(s)", () => {
    expect(resolverMetadataBase(undefined).origin).toBe(ORIGEN);
    expect(resolverMetadataBase("").origin).toBe(ORIGEN);
    expect(resolverMetadataBase("no es una url").origin).toBe(ORIGEN);
    expect(resolverMetadataBase("javascript:alert(1)").origin).toBe(ORIGEN);
    expect(resolverMetadataBase("ftp://archivos.example/pay").origin).toBe(ORIGEN);
  });

  it("acepta una URL http(s) y se queda con el origen", () => {
    expect(resolverMetadataBase("https://pay.example/panel").origin).toBe("https://pay.example");
    expect(resolverMetadataBase("http://127.0.0.1:3000/pagar/cob_x").origin).toBe("http://127.0.0.1:3000");
  });
});

describe("documentos JSON-LD", () => {
  it("publica los cuatro tipos JSON-LD exigidos, sin VideoObject", () => {
    delete process.env.NEXT_PUBLIC_APP_URL;
    const documentos = documentosJsonLd();
    const porTipo = new Map(documentos.map((documento) => [documento["@type"], documento]));

    expect([...porTipo.keys()].sort()).toEqual(
      ["FAQPage", "Organization", "SoftwareApplication", "SoftwareSourceCode"].sort(),
    );

    for (const documento of documentos) {
      expect(documento["@context"]).toBe("https://schema.org");
      const serial = serializarJsonLd(documento);
      expect(serial).not.toContain("</script>");
      expect(serial).not.toContain("PAYVRO OS");
      expect(JSON.parse(serial)).toEqual(documento);
    }

    const aplicacion = porTipo.get("SoftwareApplication");
    expect(aplicacion).toMatchObject({
      name: "PAYVRO",
      operatingSystem: "Web",
      license: "https://github.com/GNOSIXSI/payvro-os/blob/main/LICENSE",
    });
    expect(aplicacion).not.toHaveProperty("offers");
    expect(aplicacion).not.toHaveProperty("codeRepository");
    expect(porTipo.get("SoftwareSourceCode")).toMatchObject({
      "@id": "https://github.com/GNOSIXSI/payvro-os#source",
      name: "PAYVRO",
      codeRepository: "https://github.com/GNOSIXSI/payvro-os",
      programmingLanguage: "TypeScript",
      license: "https://github.com/GNOSIXSI/payvro-os/blob/main/LICENSE",
    });

    expect(porTipo.get("Organization")).toMatchObject({
      name: "GNOSIX",
      url: "https://gnosix.io",
    });

    const faq = porTipo.get("FAQPage");
    const entidades = faq?.mainEntity;
    expect(Array.isArray(entidades)).toBe(true);
    if (!Array.isArray(entidades)) return;
    expect(entidades).toHaveLength(PREGUNTAS.length);
    entidades.forEach((entidad, indice) => {
      expect(entidad).toMatchObject({
        "@type": "Question",
        name: PREGUNTAS[indice]?.pregunta,
        acceptedAnswer: { "@type": "Answer", text: PREGUNTAS[indice]?.respuesta },
      });
    });
  });

  it("escapa </script> sin cambiar el valor al volver a parsear", () => {
    const ataque = "</script><script>alert(1)</script>";
    const serial = serializarJsonLd({ "@type": "FAQPage", texto: ataque });
    expect(serial).not.toContain("</script>");
    expect(serial).toContain("\\u003c");
    expect(JSON.parse(serial)).toEqual({ "@type": "FAQPage", texto: ataque });
  });

  it("usa el mismo texto de preguntas que la portada y no escribe PAYVRO OS", () => {
    expect(PREGUNTAS).toEqual([
      {
        pregunta: "¿PAYVRO cobra comisión?",
        respuesta:
          "No. Cobras con QR CoDi sin comisión y el dinero llega directo a tu cuenta bancaria, sin intermediarios ni retenciones.",
      },
      {
        pregunta: "¿Cómo confirma que el pago llegó?",
        respuesta:
          "Consulta directo al API de pey desde tu servidor. Solo libera el pedido cuando coinciden el monto exacto, moneda MXN y método CoDi, nunca por una captura.",
      },
      {
        pregunta: "¿Qué pasa si un pago no coincide?",
        respuesta:
          "Entra en cuarentena en el estado En revisión y no se libera solo, para que una persona de tu negocio lo revise con seguridad.",
      },
      {
        pregunta: "¿Puedo probarlo o instalarlo en mi servidor?",
        respuesta:
          "Sí. Puedes probar la demo sin registro aquí mismo o auto-hospedarlo desde GitHub (GNOSIXSI/payvro-os, licencia FSL-1.1-ALv2) en tu propio servidor.",
      },
    ]);
    expect(PREGUNTAS).toHaveLength(4);
    for (const item of PREGUNTAS) {
      expect(item.pregunta.length).toBeGreaterThan(8);
      expect(item.respuesta.length).toBeGreaterThan(20);
      expect(`${item.pregunta} ${item.respuesta}`).not.toContain("PAYVRO OS");
    }
    const portada = texto("components/landing-home.tsx");
    const pagina = texto("app/page.tsx");
    expect(portada).toContain('id="preguntas"');
    expect(portada).toContain("PREGUNTAS");
    expect(portada).toContain("Probar demo en vivo");
    expect(portada).toContain("Entrar al panel");
    const ctaSinModo = renderToStaticMarkup(React.createElement(CtaPrincipal, { modo: undefined }));
    expect(ctaSinModo).toContain('href="/panel"');
    expect(ctaSinModo).toContain("Entrar a PAYVRO");
    expect(ctaSinModo).not.toContain('aria-hidden="true"');
    expect(portada).not.toContain("PAYVRO OS");
    expect(pagina).not.toMatch(/^\s*"use client"/m);
    expect(pagina).toContain("application/ld+json");
    expect(pagina).toContain("LandingHome");
    expect(pagina).toContain("serializarJsonLd");
  });
});

describe("metadatos, robots, sitemap y manifest", () => {
  it("declara palabras clave precisas y canonical solo en la portada", () => {
    expect(PALABRAS_CLAVE).toEqual(
      expect.arrayContaining([
        "CoDi",
        "QR CoDi",
        "México",
        "Banxico",
        "pagos sin comisión",
        "API pey",
        "self-hosted",
        "source-available",
        "verificación bancaria",
        "Next.js",
        "Convex",
      ]),
    );
    const layout = texto("app/layout.tsx");
    const pagina = texto("app/page.tsx");
    expect(layout).toContain("PAYVRO — Cobra con QR CoDi y verifica directo en banco");
    expect(layout).toContain("resolverMetadataBase(process.env.NEXT_PUBLIC_APP_URL)");
    expect(layout).toContain("PALABRAS_CLAVE");
    expect(layout).not.toContain('canonical: "/"');
    expect(layout).toContain('category: "finance"');
    expect(layout).toContain('creator: "GNOSIX"');
    expect(layout).toContain("authors:");
    expect(pagina).toContain('export const metadata: Metadata = { alternates: { canonical: "/" } };');
  });

  it("permite rastrear todas las rutas y apunta al sitemap", () => {
    delete process.env.NEXT_PUBLIC_APP_URL;
    const regla = reglas();
    expect(regla.userAgent).toBe("*");
    expect(comoLista(regla.allow)).toContain("/");
    expect(comoLista(regla.allow)).toEqual(expect.arrayContaining(["/llms-full.txt", "/llms.txt"]));
    expect(comoLista(regla.disallow)).toEqual([]);
    expect(robots().sitemap).toBe(`${ORIGEN}/sitemap.xml`);

    process.env.NEXT_PUBLIC_APP_URL = "https://pay.example/algo";
    expect(robots().sitemap).toBe("https://pay.example/sitemap.xml");
  });

  it("incluye solo la portada, con frecuencia semanal y prioridad 1", () => {
    delete process.env.NEXT_PUBLIC_APP_URL;
    const mapa = sitemap();
    expect(mapa).toHaveLength(1);
    expect(mapa[0]).toMatchObject({
      url: `${ORIGEN}/`,
      changeFrequency: "weekly",
      priority: 1,
    });
    expect(mapa[0]).not.toHaveProperty("lastModified");
  });

  it("publica el manifest con el nombre, los colores y el icono claro", () => {
    expect(manifest()).toMatchObject({
      name: "PAYVRO",
      short_name: "PAYVRO",
      theme_color: "#076B76",
      background_color: "#F7F5F0",
    });
    expect(manifest().icons?.some((icono) => icono.src === "/brand/payvro-app-icon-claro.svg")).toBe(true);
  });
});

describe("guías para modelos y superficie pública", () => {
  it("mantiene llms.txt de la raíz idéntico a public/llms.txt", () => {
    expect(texto("llms.txt")).toBe(texto("public/llms.txt"));
  });

  it("describe el producto sin rastros internos ni menciones prohibidas", () => {
    const piezas = [
      texto("llms.txt"),
      texto("public/llms.txt"),
      texto("public/llms-full.txt"),
      ...documentosJsonLd().map((documento) => serializarJsonLd(documento)),
      PREGUNTAS.map((item) => `${item.pregunta}\n${item.respuesta}`).join("\n"),
    ];
    const guia = texto("public/llms-full.txt");
    const politicaPrivacidad =
      "Antes de enviar texto al proveedor configurado, PAYVRO aplica filtros para ocultar correos, CLABEs válidas, teléfonos, credenciales reconocidas y el nombre del negocio. Estos filtros no garantizan eliminar todos los datos personales. No introduzcas información sensible en el asistente.";
    expect(guia).toMatch(/En revisión/);
    expect(guia).toMatch(/FSL-1\.1-ALv2/);
    expect(guia).toMatch(/packages\/engine/);
    expect(guia).toMatch(/Stripe/);
    expect(guia).toMatch(/PayPal/);
    expect(guia).toMatch(/WhatsApp/);
    expect(guia).toMatch(/BYOK|llave propia/i);
    expect(texto("llms.txt")).toMatch(/1 prompt|un prompt/i);
    const documentos = documentosJsonLd().map((documento) => serializarJsonLd(documento));
    for (const pieza of [texto("README.md"), texto("llms.txt"), texto("public/llms.txt"), guia]) {
      expect(pieza).toContain(politicaPrivacidad);
    }
    for (const pieza of [...documentos, texto("README.md"), texto("llms.txt"), texto("public/llms.txt"), guia]) {
      expect(pieza).not.toMatch(/open[- ]source|código abierto/i);
    }
    expect(texto("README.md")).not.toContain("pruebas-320%2B38");

    for (const pieza of piezas) {
      for (const patron of PROHIBIDO) expect(pieza).not.toMatch(patron);
    }
  });

  it("refuerza HSTS, el referrer público y noindex en la configuración", () => {
    const config = texto("next.config.ts");
    expect(config).toContain("max-age=63072000");
    expect(config).not.toContain("includeSubDomains");
    expect(config).toContain("strict-origin-when-cross-origin");
    expect(config).toContain('value: "no-referrer"');
    expect(config).toContain('value: "no-store"');
    expect(config).toContain('value: "noindex, nofollow"');
    for (const ruta of [
      "/panel",
      "/panel/:ruta*",
      "/pagar",
      "/pagar/:ruta*",
      "/entrar",
      "/entrar/:ruta*",
      "/bienvenida",
      "/bienvenida/:ruta*",
    ]) {
      expect(config).toContain(`source: "${ruta}"`);
    }
  });

  it("ofrece plantillas de issues en español sin copiar datos sensibles", () => {
    for (const ruta of [
      ".github/ISSUE_TEMPLATE/bug_report.yml",
      ".github/ISSUE_TEMPLATE/feature_request.yml",
      ".github/ISSUE_TEMPLATE/config.yml",
    ]) {
      const cuerpo = texto(ruta);
      expect(cuerpo.length).toBeGreaterThan(40);
      for (const patron of PROHIBIDO) expect(cuerpo).not.toMatch(patron);
    }
    expect(texto(".github/ISSUE_TEMPLATE/config.yml")).toContain("blank_issues_enabled: false");
    expect(texto("README.md")).toContain("Instala PAYVRO para un solo negocio. Lee INSTALL.md");
    expect(texto("README.md")).toContain("FSL-1.1-ALv2");
    expect(texto("README.md")).toContain("CLA.md");
  });
});
