import type { NextConfig } from "next";

const cabecerasGlobales = [
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
  { key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
];

const sinIndice = { key: "X-Robots-Tag", value: "noindex, nofollow" };

const nextConfig: NextConfig = {
  async headers() {
    // Later matching rules override the same header key. Private routes stay no-referrer.
    return [
      { source: "/:ruta*", headers: cabecerasGlobales },
      ...["/pagar/:ruta*", "/panel/:ruta*"].map((source) => ({
        source,
        headers: [
          { key: "Referrer-Policy", value: "no-referrer" },
          { key: "Cache-Control", value: "no-store" },
          sinIndice,
        ],
      })),
      ...["/entrar/:ruta*", "/bienvenida/:ruta*"].map((source) => ({
        source,
        headers: [sinIndice],
      })),
    ];
  },
};

export default nextConfig;
