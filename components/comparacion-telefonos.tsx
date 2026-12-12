"use client";

import { useEffect, useState } from "react";
import { cn } from "@/lib/utils";

const INTERVALO_MS = 3200;

const FASES_PAYVRO = [
  { indice: "1", etiqueta: "QR CoDi listo", pantalla: "qr" },
  { indice: "2", etiqueta: "Cliente escanea en su banco", pantalla: "escaneo" },
  { indice: "3", etiqueta: "Confirmando en banco…", pantalla: "verificado" },
  { indice: "4", etiqueta: "Pedido liberado", pantalla: "liberado" },
] as const;

type Pantalla = (typeof FASES_PAYVRO)[number]["pantalla"];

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

export function ComparacionTelefonos() {
  const [fase, setFase] = useState(0);

  useEffect(() => {
    const media = window.matchMedia("(prefers-reduced-motion: reduce)");
    if (media.matches) return;
    const id = window.setInterval(() => {
      setFase((actual) => (actual + 1) % FASES_PAYVRO.length);
    }, INTERVALO_MS);
    return () => window.clearInterval(id);
  }, []);

  const actual = FASES_PAYVRO[fase] ?? FASES_PAYVRO[0];

  return (
    <section
      aria-label="Comparación de cobro en celular"
      className="grid min-w-0 gap-6 lg:grid-cols-2 lg:gap-8"
    >
      <div className="flex min-w-0 flex-col items-center gap-5 rounded-3xl border border-line bg-fondo p-6 sm:p-8">
        <div className="w-full text-center">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-rose-300/70 bg-rose-50 px-3 py-1 text-xs font-semibold text-rose-800 dark:border-rose-800/70 dark:bg-rose-950/40 dark:text-rose-200">
            Antes · Sin PAYVRO
          </span>
          <h3 className="mt-3 font-display text-xl font-semibold tracking-tight text-ink">
            Capturas por WhatsApp y duda en caja
          </h3>
          <p className="mt-1 text-sm text-muted">
            El cliente manda una imagen, abres tu app bancaria y concilias a mano cada pedido.
          </p>
        </div>
        <TelefonoAntes fase={fase} />
      </div>

      <div className="flex min-w-0 flex-col items-center gap-5 rounded-3xl border border-petroleo/40 bg-fondo p-6 shadow-[0_24px_60px_-34px_rgba(7,107,118,0.28)] sm:p-8">
        <div className="w-full text-center">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-codi/40 bg-codi/12 px-3 py-1 text-xs font-semibold text-[#147A40] dark:text-[#4ADE80]">
            <span className="size-2 rounded-full bg-codi payvro-isotipo-pulso" aria-hidden="true" />
            Con PAYVRO · Directo en banco
          </span>
          <h3 className="mt-3 font-display text-xl font-semibold tracking-tight text-ink">
            QR CoDi confirmado al instante
          </h3>
          <p className="mt-1 text-sm text-muted">
            Tu cliente escanea en su banco y tu pantalla cambia sola a Liberado en cuanto entra el dinero.
          </p>
        </div>
        <TelefonoPayvro fase={actual} />
      </div>
    </section>
  );
}

function MarcoIphone({ children, etiqueta }: { children: React.ReactNode; etiqueta: string }) {
  return (
    <div role="region" aria-label={etiqueta} className="mx-auto w-full max-w-[268px] px-1">
      <div className="relative rounded-[2.65rem] bg-gradient-to-b from-[#8b949c] via-[#3a444c] to-[#1a2127] p-[2px] shadow-[0_26px_48px_-26px_rgba(12,20,26,0.55)]">
        <span aria-hidden="true" className="absolute top-24 -left-[2px] h-7 w-[3px] rounded-l-sm bg-[#3a444c]" />
        <span aria-hidden="true" className="absolute top-36 -left-[2px] h-11 w-[3px] rounded-l-sm bg-[#3a444c]" />
        <span aria-hidden="true" className="absolute top-32 -right-[2px] h-14 w-[3px] rounded-r-sm bg-[#3a444c]" />
        <div className="rounded-[2.55rem] bg-[#0b0d10] p-[9px] shadow-[inset_0_0_0_1px_rgba(255,255,255,0.06)]">
          <div className="relative overflow-hidden rounded-[2.05rem] bg-tarjeta">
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
              className="absolute top-[9px] left-1/2 h-[20px] w-[86px] -translate-x-1/2 rounded-full bg-[#0b0d10]"
            />
            {children}
            <div className="flex justify-center pb-2.5" aria-hidden="true">
              <span className="h-1 w-24 rounded-full bg-ink/25" />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

function TelefonoAntes({ fase }: { fase: number }) {
  const revisando = fase === 1 || fase === 2;
  const alerta = fase === 3;

  return (
    <MarcoIphone etiqueta="Celular sin PAYVRO">
      <div className="mt-2 flex min-h-[346px] flex-col bg-[#ECE5DD] dark:bg-[#0D1418]">
        <div className="flex items-center gap-2.5 bg-[#075E54] px-3.5 py-2.5 text-white">
          <span className="flex size-7 items-center justify-center rounded-full bg-white/20 text-xs font-bold">C</span>
          <div className="min-w-0 text-left">
            <p className="truncate text-xs font-semibold leading-tight">Cliente WhatsApp</p>
            <p className="text-[10px] text-white/75">en línea</p>
          </div>
        </div>

        <div className="flex flex-1 flex-col gap-2.5 p-3 text-left">
          <div className="max-w-[92%] rounded-xl rounded-tl-sm bg-white p-2.5 shadow-2xs dark:bg-[#1A262E]">
            <div className="relative overflow-hidden rounded-lg border border-dashed border-rose-300 bg-[#F7F5F0] p-2.5 dark:border-rose-800 dark:bg-[#111B21]">
              <p className="text-[10px] font-medium text-muted">IMG_comprobante_wa.jpg</p>
              <p className="mt-0.5 font-display text-sm font-bold text-ink tabular-nums">$450.00 MXN</p>
              <span
                className={cn(
                  "mt-1.5 inline-block rounded px-1.5 py-0.5 text-[9px] font-bold tracking-wide uppercase transition-opacity duration-300",
                  alerta
                    ? "bg-rose-600 text-white opacity-100"
                    : "bg-amber-500/20 text-amber-900 opacity-100 dark:text-amber-300",
                )}
              >
                {alerta ? "Sin verificar" : fase === 0 ? "Captura recibida" : "Captura reenviada"}
              </span>
            </div>
            <p className="mt-1.5 text-[11px] text-ink">Ya te deposité, ¿me pasas el pedido?</p>
          </div>

          <div
            className={cn(
              "ml-auto max-w-[88%] rounded-xl rounded-tr-sm px-2.5 py-2 text-[11px] transition-opacity duration-300",
              revisando || alerta
                ? "bg-[#DCF8C6] text-[#142B3B] opacity-100 dark:bg-[#005C4B] dark:text-white"
                : "bg-[#DCF8C6] text-[#142B3B] opacity-0 dark:bg-[#005C4B] dark:text-white",
            )}
            aria-hidden={!revisando && !alerta}
          >
            {alerta
              ? "Todavía no aparece en mi banca…"
              : "Dame 2 min, estoy revisando mi app bancaria…"}
          </div>

          <div className="mt-auto rounded-lg border border-rose-300/70 bg-rose-50/90 px-2.5 py-1.5 text-center text-[11px] font-semibold text-rose-800 dark:border-rose-800 dark:bg-rose-950/60 dark:text-rose-200">
            Conciliación manual · riesgo de captura falsa
          </div>
        </div>
      </div>
    </MarcoIphone>
  );
}

function TelefonoPayvro({ fase }: { fase: (typeof FASES_PAYVRO)[number] }) {
  return (
    <MarcoIphone etiqueta="Celular del cobro">
      <div aria-hidden="true" className="mx-5 mt-2 h-0.5 overflow-hidden rounded-full bg-line">
        <div key={fase.pantalla} className="payvro-progreso h-full bg-petroleo" />
      </div>
      <div className="flex min-h-[344px] flex-col px-4 pt-3.5 pb-3" data-fase={fase.indice}>
        <p className="truncate text-center font-display text-xs font-semibold text-muted">Dulces Ana — Ejemplo</p>
        <p className="mt-0.5 text-center font-display text-2xl font-bold tracking-tight text-ink tabular-nums">
          $450.00 <span className="text-xs font-semibold text-muted">MXN</span>
        </p>
        <div key={fase.pantalla} className="payvro-entrada flex flex-1 flex-col items-center justify-center">
          <PantallaFase pantalla={fase.pantalla} />
        </div>
        <div className="mt-2 flex items-center justify-center gap-1.5">
          {FASES_PAYVRO.map((item) => (
            <span
              key={item.indice}
              aria-hidden="true"
              className={cn(
                "h-1.5 rounded-full transition-all duration-300",
                item.indice === fase.indice ? "w-5 bg-petroleo" : "w-1.5 bg-line",
              )}
            />
          ))}
        </div>
      </div>
    </MarcoIphone>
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
        <p className="text-xs font-semibold text-ink">Escaneando en su banco…</p>
      </div>
    );
  }

  if (pantalla === "verificado") {
    return (
      <div className="flex flex-col items-center gap-2.5 text-center">
        <span aria-hidden="true" className="inline-flex size-14 items-center justify-center rounded-full bg-petroleo/15 text-petroleo">
          <Check />
        </span>
        <p className="font-display text-base font-semibold text-ink">Pago verificado</p>
        <p className="text-xs font-medium text-muted">Confirmado directo en banco</p>
      </div>
    );
  }

  if (pantalla === "liberado") {
    return (
      <div className="flex flex-col items-center gap-2.5 text-center">
        <span aria-hidden="true" className="inline-flex size-14 items-center justify-center rounded-full bg-codi text-white shadow-[0_12px_28px_-10px_rgba(38,166,91,0.75)]">
          <Check />
        </span>
        <p className="font-display text-base font-semibold text-ink">Pedido liberado</p>
        <p className="text-xs font-medium text-[#147A40] dark:text-[#4ADE80]">Listo para entregar ✓</p>
      </div>
    );
  }

  return (
    <div className="flex flex-col items-center gap-3">
      <QrMarca />
      <p className="text-xs font-semibold text-ink">QR CoDi · Monto fijo</p>
    </div>
  );
}

function QrMarca() {
  return (
    <div className="rounded-2xl border border-line bg-white p-3">
      <svg viewBox="0 0 9 9" className="size-32 text-[#142B3B]" shapeRendering="crispEdges" aria-hidden="true">
        {CELDAS_QR.map(([x, y]) => (
          <rect key={`${x}-${y}`} x={x} y={y} width="1" height="1" fill="currentColor" />
        ))}
        <rect x="1" y="1" width="1" height="1" fill="#00B8B2" />
        <rect x="7" y="1" width="1" height="1" fill="#EF006D" />
        <rect x="1" y="7" width="1" height="1" fill="#FF7900" />
        <rect x="4" y="4" width="1" height="1" fill="#FFC400" />
      </svg>
    </div>
  );
}

function Check() {
  return (
    <svg viewBox="0 0 24 24" className="size-7" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
      <path className="payvro-trazo" d="m5.5 12.5 4.2 4.2 8.8-9.2" />
    </svg>
  );
}
