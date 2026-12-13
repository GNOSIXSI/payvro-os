import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "PAYVRO",
    short_name: "PAYVRO",
    description: "Cobra con QR CoDi de monto fijo y verifica el pago directo en el banco antes de liberar el pedido.",
    lang: "es-MX",
    start_url: "/",
    display: "standalone",
    theme_color: "#076B76",
    background_color: "#F7F5F0",
    icons: [
      {
        src: "/brand/payvro-app-icon-claro.svg",
        type: "image/svg+xml",
        sizes: "any",
        purpose: "any",
      },
    ],
  };
}
