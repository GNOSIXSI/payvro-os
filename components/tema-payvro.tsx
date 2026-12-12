"use client";

import { useEffect, useState } from "react";

export const CLAVE_TEMA = "payvro_tema";
export const EVENTO_TEMA = "payvro-tema-cambio";
export type Tema = "claro" | "oscuro";

const CSS_OSCURO = `
html.dark {
  --ink: #f4f1ea;
  --paper: #101a22;
  --tint: #1b2832;
  --line: #2d4452;
  --muted: #b7c6ce;
  --background: #101a22;
  --foreground: #f4f1ea;
  color-scheme: dark;
}
html.dark body {
  background: var(--background);
  color: var(--foreground);
}
html.dark .bg-white {
  background-color: #172630;
}
`;

export function leerTema(): Tema {
  if (typeof window === "undefined") return "claro";
  return window.localStorage.getItem(CLAVE_TEMA) === "oscuro" ? "oscuro" : "claro";
}

export function aplicarTema(tema: Tema): void {
  window.localStorage.setItem(CLAVE_TEMA, tema);
  document.documentElement.classList.toggle("dark", tema === "oscuro");
  window.dispatchEvent(new Event(EVENTO_TEMA));
}

export function TemaPayvro() {
  useEffect(() => {
    document.documentElement.classList.toggle("dark", leerTema() === "oscuro");
    const sincronizar = () => {
      document.documentElement.classList.toggle("dark", leerTema() === "oscuro");
    };
    window.addEventListener(EVENTO_TEMA, sincronizar);
    return () => window.removeEventListener(EVENTO_TEMA, sincronizar);
  }, []);

  return <style>{CSS_OSCURO}</style>;
}

export function useTema(): Tema {
  const [tema, setTema] = useState<Tema>("claro");
  useEffect(() => {
    const sincronizar = () => setTema(leerTema());
    sincronizar();
    window.addEventListener(EVENTO_TEMA, sincronizar);
    return () => window.removeEventListener(EVENTO_TEMA, sincronizar);
  }, []);
  return tema;
}
