"use client";

import { Fragment, useEffect, useState } from "react";
import { cn } from "@/lib/utils";

const PASOS_FLUJO = [
  {
    numero: "01",
    titulo: "Generas el QR",
    descripcion: "Escribes monto y concepto. Compartes el QR o el link por WhatsApp en segundos.",
    tipo: "qr" as const,
  },
  {
    numero: "02",
    titulo: "Tu cliente escanea en su banco",
    descripcion: "Paga con CoDi desde su app bancaria de siempre, sin tarjetas ni registros.",
    tipo: "escaneo" as const,
  },
  {
    numero: "03",
    titulo: "Confirmado con recibo PDF",
    descripcion: "El banco confirma el depósito, se marca Liberado y descargas tu recibo PDF.",
    tipo: "recibo" as const,
  },
];

export function FlujoPasosLanding() {
  const [activo, setActivo] = useState(0);
  const [pausado, setPausado] = useState(false);

  useEffect(() => {
    const media = window.matchMedia("(prefers-reduced-motion: reduce)");
    if (media.matches || pausado) return;
    const id = window.setInterval(() => {
      setActivo((n) => (n + 1) % PASOS_FLUJO.length);
    }, 3200);
    return () => window.clearInterval(id);
  }, [pausado]);

  return (
    <Fragment>
      <div className="mb-3 flex justify-end">
        <button
          type="button"
          aria-pressed={pausado}
          onClick={() => setPausado((actual) => !actual)}
          className="inline-flex min-h-11 items-center justify-center rounded-full border border-line bg-tarjeta px-4 text-xs font-semibold text-muted transition-colors hover:text-ink focus-visible:outline-2 focus-visible:outline-petroleo"
        >
          {pausado ? "Reanudar animación" : "Pausar animación"}
        </button>
      </div>
    <ol className="flex flex-col items-stretch gap-3 md:flex-row md:items-stretch md:gap-0">
      {PASOS_FLUJO.map((paso, idx) => {
        const enfocado = idx === activo;
        const completado = idx < activo;
        const tieneSiguiente = idx < PASOS_FLUJO.length - 1;
        return (
          <Fragment key={paso.numero}>
            <li
              tabIndex={0}
              onMouseEnter={() => setActivo(idx)}
              onFocus={() => setActivo(idx)}
              className={cn(
                "group flex min-w-0 flex-1 flex-col overflow-hidden rounded-3xl border bg-fondo transition-[border-color,box-shadow,transform] duration-300 focus-visible:outline-2 focus-visible:outline-petroleo",
                enfocado
                  ? "border-petroleo/65 shadow-[0_24px_50px_-30px_rgba(7,107,118,0.38)] -translate-y-0.5"
                  : completado
                    ? "border-codi/40"
                    : "border-line hover:border-petroleo/40",
              )}
            >
              <div className="relative flex h-44 items-center justify-center overflow-hidden border-b border-line bg-tarjeta/80 px-5 py-4">
                <EscenaMini tipo={paso.tipo} activo={enfocado} pausado={pausado} />
              </div>

              <div className="flex flex-1 flex-col justify-between gap-3 p-6">
                <div>
                  <span
                    className={cn(
                      "inline-flex font-mono text-xs font-bold tracking-wider",
                      enfocado ? "text-petroleo" : completado ? "text-codi" : "text-muted",
                    )}
                  >
                    {paso.numero}
                  </span>
                  <h3 className="mt-1 font-display text-xl font-semibold tracking-tight text-ink">{paso.titulo}</h3>
                  <p className="mt-1.5 text-sm leading-relaxed text-muted">{paso.descripcion}</p>
                </div>
                <div aria-hidden="true" className="h-1 w-full overflow-hidden rounded-full bg-line/70">
                  <div
                    key={`${paso.numero}-${enfocado ? "on" : "off"}`}
                    style={{ animationPlayState: pausado ? "paused" : "running" }}
                    className={cn(
                      "h-full rounded-full transition-all duration-300",
                      enfocado
                        ? "payvro-progreso w-full bg-petroleo"
                        : completado
                          ? "w-full bg-codi"
                          : "w-0 bg-petroleo",
                    )}
                  />
                </div>
              </div>
            </li>

            {tieneSiguiente ? (
              <li
                aria-hidden="true"
                className="flex shrink-0 items-center justify-center py-1 md:w-12 md:py-0"
              >
                <div className="relative flex h-7 w-px items-center justify-center bg-line md:h-0.5 md:w-full">
                  <span
                    className={cn(
                      "absolute inset-0 transition-opacity duration-500",
                      idx <= activo ? "bg-petroleo opacity-100" : "opacity-0",
                    )}
                  />
                  <span
                    className={cn(
                      "relative z-10 flex size-7 items-center justify-center rounded-full border transition-all duration-300",
                      idx === activo
                        ? "border-petroleo bg-petroleo text-white shadow-[0_0_16px_rgba(7,107,118,0.45)]"
                        : idx < activo
                          ? "border-codi bg-codi text-white"
                          : "border-line bg-tarjeta text-muted",
                    )}
                  >
                    <svg viewBox="0 0 16 16" className="size-3.5 rotate-90 md:rotate-0" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                      <path d="M3.5 8h9M9 4.5 12.5 8 9 11.5" />
                    </svg>
                  </span>
                </div>
              </li>
            ) : null}
          </Fragment>
        );
      })}
    </ol>
  </Fragment>
  );
}

function EscenaMini({ tipo, activo, pausado }: { tipo: "qr" | "escaneo" | "recibo"; activo: boolean; pausado: boolean }) {
  if (tipo === "qr") {
    return (
      <div className="flex w-full max-w-[238px] items-center justify-between gap-3 rounded-2xl border border-line bg-fondo p-3.5 shadow-xs">
        <div className="min-w-0">
          <p className="text-[11px] font-medium text-muted">Consulta</p>
          <p className="font-display text-lg font-bold tracking-tight text-ink tabular-nums">$650.00</p>
          <span className="mt-1.5 inline-flex items-center gap-1 rounded-full bg-codi/15 px-2 py-0.5 text-[10px] font-semibold text-codi">
            <span
              style={{ animationPlayState: pausado ? "paused" : "running" }}
              className={cn("size-1.5 rounded-full bg-codi", activo && "payvro-isotipo-pulso")}
            />
            WhatsApp · QR
          </span>
        </div>
        <div className="flex size-16 shrink-0 items-center justify-center rounded-xl border border-line bg-white p-1.5 shadow-2xs">
          <svg viewBox="0 0 9 9" className="size-full text-[#142B3B]" shapeRendering="crispEdges" aria-hidden="true">
            <rect x="0" y="0" width="3" height="3" fill="currentColor" />
            <rect x="1" y="1" width="1" height="1" fill="#00B8B2" />
            <rect x="6" y="0" width="3" height="3" fill="currentColor" />
            <rect x="7" y="1" width="1" height="1" fill="#EF006D" />
            <rect x="0" y="6" width="3" height="3" fill="currentColor" />
            <rect x="1" y="7" width="1" height="1" fill="#FF7900" />
            <rect x="4" y="1" width="1" height="2" fill="currentColor" />
            <rect x="4" y="4" width="2" height="1" fill="currentColor" />
            <rect x="7" y="5" width="2" height="2" fill="currentColor" />
            <rect x="4" y="7" width="2" height="2" fill="#076B76" />
          </svg>
        </div>
      </div>
    );
  }

  if (tipo === "escaneo") {
    return (
      <div className="flex w-full max-w-[238px] items-center gap-3.5 rounded-2xl border border-line bg-[#0C141A] p-3.5 text-white shadow-sm">
        <div className="relative flex size-16 shrink-0 items-center justify-center rounded-xl border border-[#00B8B2]/45 bg-white p-1.5">
          <svg viewBox="0 0 9 9" className="size-full text-[#142B3B]" shapeRendering="crispEdges" aria-hidden="true">
            <rect x="0" y="0" width="3" height="3" fill="currentColor" />
            <rect x="6" y="0" width="3" height="3" fill="currentColor" />
            <rect x="0" y="6" width="3" height="3" fill="currentColor" />
            <rect x="4" y="2" width="1" height="3" fill="currentColor" />
            <rect x="6" y="4" width="3" height="1" fill="currentColor" />
            <rect x="4" y="6" width="3" height="2" fill="#076B76" />
          </svg>
          <span
            aria-hidden="true"
            style={{ animationPlayState: pausado ? "paused" : "running" }}
            className={cn(
              "absolute inset-x-1 top-2 h-0.5 rounded-full bg-[#00B8B2] shadow-[0_0_8px_#00B8B2]",
              activo && "payvro-escaneo",
            )}
          />
        </div>
        <div className="min-w-0">
          <p className="text-[11px] font-semibold text-[#7BF4EF]">App bancaria · CoDi</p>
          <p className="mt-0.5 text-xs font-semibold text-white">Pagando $650.00</p>
          <p className="mt-1 text-[10px] text-[#9EB2BE]">Sin tarjetas ni contracargos</p>
        </div>
      </div>
    );
  }

  return (
    <div className="flex w-full max-w-[244px] flex-col gap-2 rounded-2xl border border-codi/35 bg-fondo p-3.5 shadow-xs">
      <div className="flex items-center justify-between gap-2">
        <span className="font-display text-base font-bold text-ink tabular-nums">$650.00 MXN</span>
        <span className="inline-flex items-center gap-1 rounded-full bg-codi/15 px-2.5 py-0.5 text-[11px] font-bold text-codi">
          <span
            style={{ animationPlayState: pausado ? "paused" : "running" }}
            className={cn("size-1.5 rounded-full bg-codi", activo && "payvro-isotipo-pulso")}
          />
          Liberado
        </span>
      </div>
      <div className="flex items-center justify-between rounded-xl border border-line bg-tarjeta px-2.5 py-1.5 text-[11px]">
        <span className="truncate font-medium text-ink">Recibo-PAYVRO.pdf</span>
        <span className="shrink-0 font-semibold text-petroleo dark:text-[#7BF4EF]">↓ PDF</span>
      </div>
    </div>
  );
}
