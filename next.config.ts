import type { NextConfig } from "next";

const cabecerasGlobales = [
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
  { key: "Strict-Transport-Security", value: "max-age=63072000" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
];

const sinIndice = { key: "X-Robots-Tag", value: "noindex, nofollow" };
const cabecerasRutasPrivadas = [
  { key: "Referrer-Policy", value: "no-referrer" },
  { key: "Cache-Control", value: "no-store" },
  sinIndice,
];
const cabecerasSoloNoIndex = [sinIndice];

const nextConfig: NextConfig = {
  async headers() {
    // Later matching rules override the same header key. Private routes stay no-referrer.
    return [
      { source: "/:ruta*", headers: cabecerasGlobales },
      { source: "/panel", headers: cabecerasRutasPrivadas },
      { source: "/panel/:ruta*", headers: cabecerasRutasPrivadas },
      { source: "/pagar", headers: cabecerasRutasPrivadas },
      { source: "/pagar/:ruta*", headers: cabecerasRutasPrivadas },
      { source: "/entrar", headers: cabecerasSoloNoIndex },
      { source: "/entrar/:ruta*", headers: cabecerasSoloNoIndex },
      { source: "/bienvenida", headers: cabecerasSoloNoIndex },
      { source: "/bienvenida/:ruta*", headers: cabecerasSoloNoIndex },
    ];
  },
};

export default nextConfig;
