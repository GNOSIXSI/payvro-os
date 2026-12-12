"use client";

import { useEffect, useState } from "react";

export const CLAVE_ONBOARDING = "payvro_onboarding_v1";
export const EVENTO_GUIA = "payvro-abrir-guia";

export const PASOS_GUIA = [
  {
    titulo: "Revisa el resumen",
    texto: "En Inicio ves lo cobrado hoy, lo que falta liberar y si hay algo en revisión.",
  },
  {
    titulo: "Crea un cobro CoDi",
    texto: "El monto va de $0.01 a $50,000.00 MXN y el concepto admite hasta 40 caracteres.",
  },
  {
    titulo: "Pregunta al Agente",
    texto: "Consulta tus cobros y prepara borradores. Ningún cobro se emite sin tu confirmación.",
  },
] as const;

export function debeMostrarOnboarding(webdriver: boolean, marca: string | null): boolean {
  if (webdriver) return false;
  return marca !== "omitido" && marca !== "listo";
}

export function OnboardingPanel() {
  const [abierto, setAbierto] = useState(false);
  const [paso, setPaso] = useState(0);

  useEffect(() => {
    const abrir = () => {
      setPaso(0);
      setAbierto(true);
    };
    window.addEventListener(EVENTO_GUIA, abrir);
    const arranque = window.setTimeout(() => {
      if (debeMostrarOnboarding(navigator.webdriver === true, window.localStorage.getItem(CLAVE_ONBOARDING))) {
        setAbierto(true);
      }
    }, 0);
    return () => {
      window.clearTimeout(arranque);
      window.removeEventListener(EVENTO_GUIA, abrir);
    };
  }, []);

  function cerrar(marca: "omitido" | "listo") {
    window.localStorage.setItem(CLAVE_ONBOARDING, marca);
    setAbierto(false);
  }

  if (!abierto) return null;
  const actual = PASOS_GUIA[paso] ?? PASOS_GUIA[0];
  const ultimo = paso >= PASOS_GUIA.length - 1;

  return (
    <div
      role="dialog"
      aria-label="Guía rápida"
      className="fixed right-4 bottom-24 z-30 w-[min(100%-2rem,22rem)] rounded-2xl border border-line bg-white p-5 shadow-lg md:bottom-6"
    >
      <p className="text-xs font-semibold tabular-nums text-muted">Paso {paso + 1} de 3</p>
      <h2 className="mt-1 font-display text-lg font-semibold text-ink">{actual.titulo}</h2>
      <p className="mt-2 text-sm leading-relaxed text-muted">{actual.texto}</p>
      <div className="mt-4 flex items-center justify-between gap-2">
        <button
          type="button"
          onClick={() => cerrar("omitido")}
          className="payvro-btn inline-flex min-h-11 cursor-pointer items-center px-2 text-sm font-semibold text-muted hover:text-ink"
        >
          Omitir
        </button>
        <div className="flex items-center gap-2">
          {paso > 0 ? (
            <button
              type="button"
              onClick={() => setPaso((actualPaso) => actualPaso - 1)}
              className="payvro-btn inline-flex min-h-11 cursor-pointer items-center rounded-lg border border-line px-3 text-sm font-semibold text-ink"
            >
              Atrás
            </button>
          ) : null}
          <button
            type="button"
            onClick={() => (ultimo ? cerrar("listo") : setPaso((actualPaso) => actualPaso + 1))}
            className="payvro-btn inline-flex min-h-11 cursor-pointer items-center rounded-lg bg-petroleo px-3 text-sm font-semibold text-white"
          >
            {ultimo ? "Listo" : "Siguiente"}
          </button>
        </div>
      </div>
    </div>
  );
}
