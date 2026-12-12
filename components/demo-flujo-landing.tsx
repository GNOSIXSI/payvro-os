"use client";

import { useEffect, useState } from "react";
import { cn } from "@/lib/utils";

const INTERVALO_MS = 4000;

const FASES = [
  { indice: "1", titulo: "Generas QR", pantalla: "qr" },
  { indice: "2", titulo: "Cliente escanea en su banco", pantalla: "escaneo" },
  { indice: "3", titulo: "Verificado directo en banco", pantalla: "verificado" },
  { indice: "4", titulo: "Pedido liberado", pantalla: "liberado" },
] as const;

type Pantalla = (typeof FASES)[number]["pantalla"];

const CELDAS_QR: ReadonlyArray<readonly [number, number]> = [
  [0, 0], [1, 0], [2, 0], [4, 0], [6, 0], [7, 0], [8, 0],
  [0, 1], [2, 1], [4, 1], [6, 1], [8, 1],
  [0, 2], [1, 2], [2, 2], [5, 2], [6, 2], [7, 2], [8, 2],
  [1, 3], [3, 3], [5, 3], [7, 3],
  [0, 4], [2, 4], [6, 4], [8, 4],
  [1, 5], [3, 5], [5, 5], [7, 5],
  [0, 6], [1, 6], [2, 6], [4, 6], [6, 6], [8, 6],
  [0, 7], [2, 7], [5, 7], [7, 7],
  [0, 8], [1, 8], [2, 8], [4, 8], [6, 8], [7, 8], [8, 8],
];

export function DemoFlujoLanding() {
  const [fase, setFase] = useState(0);

  useEffect(() => {
    const media = window.matchMedia("(prefers-reduced-motion: reduce)");
    if (media.matches) return;
    const id = window.setInterval(() => {
      setFase((actual) => (actual + 1) % FASES.length);
    }, INTERVALO_MS);
    return () => window.clearInterval(id);
  }, []);

  const actual = FASES[fase] ?? FASES[0];

  return (
    <section
      aria-label="Demostración del cobro en el celular"
      className="grid min-w-0 items-center gap-8 lg:grid-cols-[minmax(0,1fr)_300px] lg:gap-14"
    >
      <ol aria-label="Pasos del cobro" className="flex min-w-0 flex-col gap-2">
        {FASES.map((item, indice) => {
          const activo = indice === fase;
          return (
            <li
              key={item.titulo}
              data-fase={item.indice}
              aria-current={activo ? "step" : undefined}
              className={cn(
                "rounded-2xl border px-4 py-3 transition-colors duration-300",
                activo ? "border-petroleo bg-fondo" : "border-transparent",
              )}
            >
              <p className={cn("font-mono text-xs font-semibold", activo ? "text-petroleo" : "text-muted")}>
                {item.indice}
              </p>
              <p className={cn("font-display text-lg font-semibold tracking-tight", activo ? "text-ink" : "text-muted")}>
                {item.titulo}
              </p>
            </li>
          );
        })}
      </ol>
      <Telefono pantalla={actual.pantalla} />
    </section>
  );
}

function Telefono({ pantalla }: { pantalla: Pantalla }) {
  return (
    <div role="region" aria-label="Celular del cobro" className="mx-auto w-full max-w-[280px] px-1">
      <div className="relative rounded-[2.75rem] bg-gradient-to-b from-[#8b949c] via-[#3a444c] to-[#1a2127] p-[2px] shadow-[0_28px_50px_-28px_rgba(12,20,26,0.65)]">
        <span aria-hidden="true" className="absolute top-24 -left-[2px] h-7 w-[3px] rounded-l-sm bg-[#3a444c]" />
        <span aria-hidden="true" className="absolute top-36 -left-[2px] h-12 w-[3px] rounded-l-sm bg-[#3a444c]" />
        <span aria-hidden="true" className="absolute top-32 -right-[2px] h-16 w-[3px] rounded-r-sm bg-[#3a444c]" />
        <div className="rounded-[2.65rem] bg-[#0b0d10] p-[10px] shadow-[inset_0_0_0_1px_rgba(255,255,255,0.06)]">
          <div className="relative overflow-hidden rounded-[2.15rem] bg-tarjeta">
            <div className="flex items-center justify-between px-5 pt-3 text-[11px] font-semibold text-ink">
              <span>9:41</span>
              <span aria-hidden="true" className="flex items-center gap-1">
                <span className="h-1.5 w-3 rounded-sm bg-ink/70" />
                <span className="h-2 w-4 rounded-[3px] border border-ink/50 p-px">
                  <span className="block h-full w-2/3 rounded-[1px] bg-ink/70" />
                </span>
              </span>
            </div>
            <div
              aria-hidden="true"
              className="absolute top-[9px] left-1/2 h-[22px] w-[92px] -translate-x-1/2 rounded-full bg-[#0b0d10] shadow-[inset_0_0_0_1px_rgba(255,255,255,0.08)]"
            />
            <div aria-hidden="true" className="mx-5 mt-2 h-0.5 overflow-hidden rounded-full bg-line">
              <div key={pantalla} className="payvro-progreso h-full bg-petroleo" />
            </div>
            <div className="flex min-h-[360px] flex-col px-4 pt-4 pb-3">
              <p className="truncate text-center font-display text-sm font-semibold text-ink">Dulces Ana — Ejemplo</p>
              <p className="mt-1 text-center font-display text-[1.65rem] font-semibold tracking-tight text-ink tabular-nums">
                $450.00 <span className="text-xs font-semibold text-muted">MXN</span>
              </p>
              <div key={pantalla} className="payvro-entrada flex flex-1 flex-col items-center justify-center">
                <PantallaFase pantalla={pantalla} />
              </div>
            </div>
            <div className="flex justify-center pb-2.5" aria-hidden="true">
              <span className="h-1 w-24 rounded-full bg-ink/25" />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

function PantallaFase({ pantalla }: { pantalla: Pantalla }) {
  if (pantalla === "escaneo") {
    return (
      <div className="flex flex-col items-center gap-3">
        <div className="relative">
          <QrMarca />
          <span aria-hidden="true" className="payvro-escaneo absolute inset-x-3 top-3 h-0.5 rounded-full bg-petroleo" />
        </div>
        <p className="text-sm font-semibold text-ink">Escaneando en su banco</p>
      </div>
    );
  }

  if (pantalla === "verificado") {
    return (
      <div className="flex flex-col items-center gap-3 text-center">
        <span aria-hidden="true" className="inline-flex size-14 items-center justify-center rounded-full bg-[#D6F2F0] text-[#04575F]">
          <Check />
        </span>
        <p className="font-display text-lg font-semibold text-ink">Pago verificado</p>
        <p className="text-xs font-medium text-muted">Directo en banco</p>
      </div>
    );
  }

  if (pantalla === "liberado") {
    return (
      <div className="flex flex-col items-center gap-3 text-center">
        <span aria-hidden="true" className="inline-flex size-14 items-center justify-center rounded-full bg-petroleo text-white">
          <Check />
        </span>
        <p className="font-display text-lg font-semibold text-ink">Pedido liberado</p>
        <p className="text-xs font-medium text-muted">Listo para entregar</p>
      </div>
    );
  }

  return (
    <div className="flex flex-col items-center gap-3">
      <QrMarca />
      <p className="text-sm font-semibold text-ink">QR CoDi</p>
    </div>
  );
}

function Check() {
  return (
    <svg viewBox="0 0 24 24" className="size-7" fill="none" stroke="currentColor" strokeWidth="2.4">
      <path d="M5 13l4 4L19 7" />
    </svg>
  );
}

function QrMarca() {
  return (
    <div className="relative flex size-32 items-center justify-center rounded-2xl border border-line bg-[#FFFFFF] p-2.5 text-[#142B3B]">
      <svg aria-hidden="true" viewBox="0 0 90 90" className="size-full">
        {CELDAS_QR.map(([x, y]) => (
          <rect key={`${x}-${y}`} x={x * 10 + 1} y={y * 10 + 1} width="8" height="8" rx="1.6" fill="currentColor" />
        ))}
      </svg>
      <span className="absolute flex size-6 items-center justify-center rounded-md bg-[#FFFFFF]">
        <span className="size-3 rounded-sm bg-petroleo" />
      </span>
    </div>
  );
}
