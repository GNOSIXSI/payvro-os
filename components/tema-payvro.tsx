"use client";

import { useEffect, useState } from "react";

export const CLAVE_TEMA = "payvro_tema";
export const EVENTO_TEMA = "payvro-tema-cambio";
export type Tema = "claro" | "oscuro";

export function leerTema(): Tema {
  if (typeof window === "undefined") return "claro";
  try {
    const guardado = window.localStorage.getItem(CLAVE_TEMA);
    if (guardado === "oscuro" || guardado === "claro") return guardado;
  } catch {
    // storage unavailable
  }
  if (document.documentElement.classList.contains("dark")) return "oscuro";
  return window.matchMedia?.("(prefers-color-scheme: dark)").matches ? "oscuro" : "claro";
}

export function aplicarTema(tema: Tema): void {
  try {
    window.localStorage.setItem(CLAVE_TEMA, tema);
  } catch {
    // storage unavailable
  }
  document.documentElement.classList.toggle("dark", tema === "oscuro");
  window.dispatchEvent(new CustomEvent(EVENTO_TEMA, { detail: { tema } }));
}

export function TemaPayvro() {
  useEffect(() => {
    const sincronizar = () => {
      document.documentElement.classList.toggle("dark", leerTema() === "oscuro");
    };
    sincronizar();
    window.addEventListener(EVENTO_TEMA, sincronizar);
    window.addEventListener("storage", sincronizar);
    return () => {
      window.removeEventListener(EVENTO_TEMA, sincronizar);
      window.removeEventListener("storage", sincronizar);
    };
  }, []);

  return null;
}

export function useTema(): Tema {
  const [tema, setTema] = useState<Tema>("claro");
  useEffect(() => {
    const sincronizar = () => setTema(leerTema());
    sincronizar();
    window.addEventListener(EVENTO_TEMA, sincronizar);
    window.addEventListener("storage", sincronizar);
    return () => {
      window.removeEventListener(EVENTO_TEMA, sincronizar);
      window.removeEventListener("storage", sincronizar);
    };
  }, []);
  return tema;
}
