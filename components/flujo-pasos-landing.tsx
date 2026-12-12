"use client";

import { useEffect, useState } from "react";
import { cn } from "@/lib/utils";

const PASOS_FLUJO = [
  {
    numero: "01",
    titulo: "Generas el QR en 2 segundos",
    descripcion: "Escribes el monto en pesos y el concepto. Compartes el link o el QR directo por WhatsApp.",
    etiqueta: "Monto fijo · MXN",
    tipo: "qr" as const,
  },
  {
    numero: "02",
    titulo: "Tu cliente escanea en su banco",
    descripcion: "Abre su app bancaria de siempre y paga por CoDi, sin registrar tarjetas ni llenar formularios.",
    etiqueta: "Directo a tu cuenta",
    tipo: "escaneo" as const,
  },
  {
    numero: "03",
    titulo: "Confirmado y con recibo PDF",
    descripcion: "En cuanto el banco confirma el depósito, PAYVRO marca Liberado y te deja listo el recibo en PDF.",
    etiqueta: "Sin revisar capturas",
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
    }, 3400);
    return () => window.clearInterval(id);
  }, [pausado]);

  return (
    <ol
      className="grid gap-6 md:grid-cols-3 md:gap-7"
      onMouseEnter={() => setPausado(true)}
      onMouseLeave={() => setPausado(false)}
      onFocus={() => setPausado(true)}
      onBlur={() => setPausado(false)}
    >
      {PASOS_FLUJO.map((paso, idx) => {
        const enfocado = idx === activo;
        return (
          <li
            key={paso.numero}
            tabIndex={0}
            onMouseEnter={() => setActivo(idx)}
            onFocus={() => setActivo(idx)}
            className={cn(
              "group flex min-w-0 flex-col overflow-hidden rounded-3xl border bg-fondo transition-[border-color,box-shadow,transform] duration-300 focus-visible:outline-2 focus-visible:outline-petroleo",
              enfocado
                ? "border-petroleo/60 shadow-[0_24px_50px_-30px_rgba(7,107,118,0.35)] -translate-y-0.5"
                : "border-line hover:border-petroleo/40",
            )}
          >
            <div className="relative flex h-48 items-center justify-center overflow-hidden border-b border-line bg-tarjeta/80 px-5 py-4">
              <span
                aria-hidden="true"
                className={cn(
                  "absolute top-3 left-3 rounded-full border px-2.5 py-0.5 font-mono text-[11px] font-semibold transition-colors",
                  enfocado
                    ? "border-petroleo/40 bg-petroleo/10 text-petroleo"
                    : "border-line bg-fondo text-muted",
                )}
              >
                {paso.numero} · {paso.etiqueta}
              </span>
              <EscenaMini tipo={paso.tipo} activo={enfocado} />
            </div>

            <div className="flex flex-1 flex-col justify-between gap-3 p-6">
              <div>
                <h3 className="font-display text-xl font-semibold tracking-tight text-ink">{paso.titulo}</h3>
                <p className="mt-2 text-sm leading-relaxed text-muted">{paso.descripcion}</p>
              </div>
              <div aria-hidden="true" className="h-1 w-full overflow-hidden rounded-full bg-line/70">
                <div
                  key={`${paso.numero}-${enfocado ? "on" : "off"}`}
                  className={cn(
                    "h-full rounded-full bg-petroleo transition-all duration-300",
                    enfocado ? "payvro-progreso w-full" : "w-0",
                  )}
                />
              </div>
            </div>
          </li>
        );
      })}
    </ol>
  );
}

function EscenaMini({ tipo, activo }: { tipo: "qr" | "escaneo" | "recibo"; activo: boolean }) {
  if (tipo === "qr") {
    return (
      <div className="mt-5 flex w-full max-w-[238px] items-center justify-between gap-3 rounded-2xl border border-line bg-fondo p-3.5 shadow-xs">
        <div className="min-w-0">
          <p className="text-[11px] font-medium text-muted">Consulta</p>
          <p className="font-display text-lg font-bold tracking-tight text-ink tabular-nums">$650.00</p>
          <span className="mt-1.5 inline-flex items-center gap-1 rounded-full bg-codi/15 px-2 py-0.5 text-[10px] font-semibold text-codi">
            <span className={cn("size-1.5 rounded-full bg-codi", activo && "payvro-isotipo-pulso")} />
            WhatsApp · QR
          </span>
        </div>
        <div className="flex size-16 shrink-0 items-center justify-center rounded-xl border border-line bg-white p-1.5 shadow-2xs">
          <svg viewBox="0 0 9 9" className="size-full text-ink" shapeRendering="crispEdges" aria-hidden="true">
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
      <div className="mt-5 flex w-full max-w-[238px] items-center gap-3.5 rounded-2xl border border-line bg-[#0C141A] p-3.5 text-white shadow-sm">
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
            className={cn(
              "absolute inset-x-1 top-2 h-0.5 rounded-full bg-[#00B8B2] shadow-[0_0_8px_#00B8B2]",
              activo && "payvro-escaneo",
            )}
          />
        </div>
        <div className="min-w-0">
          <p className="text-[11px] font-semibold text-[#7BF4EF]">App bancaria · CoDi</p>
          <p className="mt-0.5 text-xs font-semibold text-white">Pagando $650.00</p>
          <p className="mt-1 text-[10px] text-[#9EB2BE]">Sin comisiones ni tarjetas</p>
        </div>
      </div>
    );
  }

  return (
    <div className="mt-5 flex w-full max-w-[244px] flex-col gap-2 rounded-2xl border border-codi/35 bg-fondo p-3.5 shadow-xs">
      <div className="flex items-center justify-between gap-2">
        <span className="font-display text-base font-bold text-ink tabular-nums">$650.00 MXN</span>
        <span className="inline-flex items-center gap-1 rounded-full bg-codi/15 px-2.5 py-0.5 text-[11px] font-bold text-codi">
          <span className={cn("size-1.5 rounded-full bg-codi", activo && "payvro-isotipo-pulso")} />
          Liberado
        </span>
      </div>
      <div className="flex items-center justify-between rounded-xl border border-line bg-tarjeta px-2.5 py-1.5 text-[11px]">
        <span className="truncate font-medium text-ink">Recibo-PAYVRO.pdf</span>
        <span className="shrink-0 font-semibold text-petroleo">↓ PDF</span>
      </div>
    </div>
  );
}
