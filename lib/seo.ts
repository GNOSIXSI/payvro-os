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
      "No calcula, no guarda y no muestra una comisión sobre el pago. El dinero va de quien paga a la cuenta del negocio. CoDi no pasa por una pasarela que retenga el depósito.",
  },
  {
    pregunta: "¿Cómo sabe que el pago llegó?",
    respuesta:
      "Consulta a pey con la llave de esa instalación. El cobro solo queda verificado si esa lectura coincide en el payable, el monto base, la moneda, el método y el destino. Una captura, una página de regreso o un dato del navegador no son prueba.",
  },
  {
    pregunta: "¿Qué pasa si algo no coincide?",
    respuesta:
      "El cobro entra en cuarentena, en el estado En revisión, y no se libera solo. Una persona del negocio resuelve ese caso.",
  },
  {
    pregunta: "¿PAYVRO guarda o mueve el dinero?",
    respuesta:
      "No. No retiene, no enruta y no dispersa fondos. Cada instalación es un solo negocio, con su propia llave.",
  },
  {
    pregunta: "¿Puedo probarlo sin llave y sin dinero real?",
    respuesta:
      "Sí. En DEMO el pago lo simula la propia instalación, la pantalla muestra la etiqueta DEMO y no llama a pey.",
  },
  {
    pregunta: "¿El asistente puede liberar un cobro?",
    respuesta:
      "No. El asistente es de solo lectura y no verifica ni libera. Antes de enviar texto al proveedor configurado, PAYVRO aplica filtros para ocultar correos, CLABEs válidas, teléfonos, credenciales reconocidas y el nombre del negocio. Estos filtros no garantizan eliminar todos los datos personales. No introduzcas información sensible en el asistente.",
  },
  {
    pregunta: "¿Dónde está el código?",
    respuesta:
      "En el repositorio público GNOSIXSI/payvro-os, con licencia FSL-1.1-ALv2. El motor de estados y de montos es TypeScript puro, separado de la interfaz.",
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

function video(base: URL): DocumentoJsonLd {
  return {
    "@context": "https://schema.org",
    "@type": "VideoObject",
    name: "Recorrido de PAYVRO en 30 segundos",
    description: "Del QR CoDi al pedido liberado, con panel en vivo y recibo PDF.",
    thumbnailUrl: new URL("/media/payvro-os-poster.png", base).href,
    contentUrl: new URL("/media/payvro-os-intro.mp4", base).href,
    uploadDate: "2026-12-12T16:00:00-06:00",
    duration: "PT30S",
    inLanguage: "es-MX",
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
  return [aplicacion(base), codigoFuente(), organizacion(), video(base), faq()];
}
