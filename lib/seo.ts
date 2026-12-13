const ORIGEN_DEFECTO = "https://payvro-os.vercel.app";
const REPOSITORIO = "https://github.com/GNOSIXSI/payvro-os";

export const PALABRAS_CLAVE = [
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
] as const;

export const PREGUNTAS = [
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
] as const;

export type DocumentoJsonLd = {
  "@context": "https://schema.org";
  "@type": string;
  [clave: string]: unknown;
};

export function resolverMetadataBase(cruda?: string | null): URL {
  if (typeof cruda === "string" && cruda.trim()) {
    try {
      const url = new URL(cruda.trim());
      if ((url.protocol === "https:" || url.protocol === "http:") && url.hostname && !url.username && !url.password) {
        return new URL(`${url.protocol}//${url.host}`);
      }
    } catch {
      // A missing or unusable value falls back to the public demo origin.
    }
  }
  return new URL(ORIGEN_DEFECTO);
}

export function serializarJsonLd(valor: unknown): string {
  return JSON.stringify(valor).replace(/</g, "\\u003c");
}

function aplicacion(base: URL): DocumentoJsonLd {
  return {
    "@context": "https://schema.org",
    "@type": "SoftwareApplication",
    name: "PAYVRO",
    applicationCategory: "FinanceApplication",
    operatingSystem: "Web",
    inLanguage: "es-MX",
    url: new URL("/", base).href,
    description:
      "Cobra con QR CoDi de monto fijo y verifica el pago directo en el banco antes de liberar el pedido.",
    license: `${REPOSITORIO}/blob/main/LICENSE`,
    author: {
      "@type": "Organization",
      name: "GNOSIX",
      url: "https://gnosix.io",
    },
  };
}

function codigoFuente(): DocumentoJsonLd {
  return {
    "@context": "https://schema.org",
    "@type": "SoftwareSourceCode",
    "@id": `${REPOSITORIO}#source`,
    name: "PAYVRO",
    codeRepository: REPOSITORIO,
    programmingLanguage: "TypeScript",
    license: `${REPOSITORIO}/blob/main/LICENSE`,
  };
}

function organizacion(): DocumentoJsonLd {
  return {
    "@context": "https://schema.org",
    "@type": "Organization",
    name: "GNOSIX",
    url: "https://gnosix.io",
  };
}

function faq(): DocumentoJsonLd {
  return {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: PREGUNTAS.map((item) => ({
      "@type": "Question",
      name: item.pregunta,
      acceptedAnswer: {
        "@type": "Answer",
        text: item.respuesta,
      },
    })),
  };
}

export function documentosJsonLd(origen?: string | null): DocumentoJsonLd[] {
  const base = resolverMetadataBase(origen ?? process.env.NEXT_PUBLIC_APP_URL);
  return [aplicacion(base), codigoFuente(), organizacion(), faq()];
}
