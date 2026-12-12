"use client";

import { useEffect } from "react";

const CLAVE = "payvro_tema";
const EVENTO = "payvro-tema-cambio";

type Tema = "claro" | "oscuro";

function temaVisible(): Tema {
  return document.documentElement.classList.contains("dark") ? "oscuro" : "claro";
}

function aplicarTema(tema: Tema) {
  document.documentElement.classList.toggle("dark", tema === "oscuro");
}

function guardarTema(tema: Tema): boolean {
  try {
    localStorage.setItem(CLAVE, tema);
    return true;
  } catch {
    return false;
  }
}

export function TemaToggle() {
  useEffect(() => {
    const alEvento = (evento: Event) => {
      const tema = (evento as CustomEvent<{ tema?: Tema }>).detail?.tema;
      if (tema === "claro" || tema === "oscuro") aplicarTema(tema);
    };
    const alStorage = (evento: StorageEvent) => {
      if (evento.key !== CLAVE) return;
      if (evento.newValue === "claro" || evento.newValue === "oscuro") aplicarTema(evento.newValue);
    };
    window.addEventListener(EVENTO, alEvento);
    window.addEventListener("storage", alStorage);
    return () => {
      window.removeEventListener(EVENTO, alEvento);
      window.removeEventListener("storage", alStorage);
    };
  }, []);

  function alternar() {
    const tema: Tema = temaVisible() === "oscuro" ? "claro" : "oscuro";
    aplicarTema(tema);
    const guardado = guardarTema(tema);
    window.dispatchEvent(new CustomEvent(EVENTO, { detail: { tema, guardado } }));
  }

  return (
    <button
      type="button"
      onClick={alternar}
      aria-label="Cambiar tema"
      className="payvro-btn inline-flex size-11 shrink-0 items-center justify-center rounded-full border border-line bg-tarjeta text-ink shadow-[0_10px_24px_-16px_rgba(12,20,26,0.55)]"
    >
      <svg viewBox="0 0 24 24" className="size-[18px] dark:hidden" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round">
        <path d="M20 14.5A7.5 7.5 0 0 1 9.5 4 7.2 7.2 0 1 0 20 14.5Z" />
      </svg>
      <svg viewBox="0 0 24 24" className="hidden size-[18px] dark:block" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round">
        <circle cx="12" cy="12" r="3.5" />
        <path d="M12 3.5v1.8M12 18.7v1.8M3.5 12h1.8M18.7 12h1.8M6 6l1.3 1.3M16.7 16.7 18 18M18 6l-1.3 1.3M7.3 16.7 6 18" />
      </svg>
    </button>
  );
}
