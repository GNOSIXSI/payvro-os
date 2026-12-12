"use client";

import Image from "next/image";
import { useState } from "react";
import { ChipEstado } from "@/components/chip-estado";
import { estadoParaDueno } from "@/lib/estados";

type Paso = 0 | 1 | 2;
type Escenario = "exacto" | "anomalo";

const PASOS: ReadonlyArray<{ id: Paso; etiqueta: string }> = [
  { id: 0, etiqueta: "1. QR CoDi" },
  { id: 1, etiqueta: "2. Verificación api.pey.mx" },
  { id: 2, etiqueta: "3. Liberado" },
];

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
  const [paso, setPaso] = useState<Paso>(0);
  const [escenario, setEscenario] = useState<Escenario>("exacto");

  const vistaEstado =
    paso === 0
      ? estadoParaDueno("esperando_pago")
      : paso === 1
        ? escenario === "exacto"
          ? estadoParaDueno("pagado_verificado")
          : estadoParaDueno("en_revision")
        : escenario === "exacto"
          ? estadoParaDueno("liberado")
          : estadoParaDueno("en_revision");

  const eventosBitacora =
    escenario === "exacto"
      ? [
          { codigo: "cobro.creado", activo: paso >= 0, alerta: false },
          { codigo: "intento.creado", activo: paso >= 0, alerta: false },
          { codigo: "pago.verificado", activo: paso >= 1, alerta: false },
          { codigo: "cobro.liberado", activo: paso >= 2, alerta: false },
        ]
      : [
          { codigo: "cobro.creado", activo: paso >= 0, alerta: false },
          { codigo: "intento.creado", activo: paso >= 0, alerta: false },
          { codigo: "monto.distinto", activo: paso >= 1, alerta: true },
          { codigo: "cobro.en_revision", activo: paso >= 2, alerta: true },
        ];

  function elegirPaso(siguiente: Paso) {
    setPaso(siguiente);
  }

  function elegirEscenario(siguiente: Escenario) {
    setEscenario(siguiente);
    setPaso(siguiente === "anomalo" ? 2 : 0);
  }

  return (
    <div className="grid min-w-0 items-center gap-8 lg:grid-cols-[minmax(0,1fr)_272px] lg:gap-10">
      <section
        aria-label="Vista previa interactiva de un cobro en PAYVRO OS"
        className="min-w-0 rounded-3xl border border-ink/10 bg-white shadow-[0_28px_50px_-34px_rgba(20,43,59,0.35)]"
      >
        <div className="flex flex-col gap-3 border-b border-line px-4 py-3 sm:flex-row sm:items-center sm:justify-between sm:px-5">
          <div className="flex min-w-0 items-center gap-2.5">
            <Image
              src="/brand/payvro-isotipo-color.svg"
              alt=""
              aria-hidden="true"
              width={22}
              height={22}
              className="size-[22px] shrink-0"
            />
            <span className="truncate font-mono text-xs font-semibold text-muted">Cobro #0142</span>
          </div>

          <div
            role="group"
            aria-label="Escenario de demostración"
            className="grid grid-cols-1 gap-1.5 min-[420px]:grid-cols-2"
          >
            <button
              type="button"
              aria-pressed={escenario === "exacto"}
              onClick={() => elegirEscenario("exacto")}
              className={`payvro-btn min-h-11 cursor-pointer rounded-full px-3 text-xs font-semibold ${
                escenario === "exacto" ? "bg-ink text-white" : "border border-line bg-white text-muted hover:text-ink"
              }`}
            >
              Pago exacto
            </button>
            <button
              type="button"
              aria-pressed={escenario === "anomalo"}
              onClick={() => elegirEscenario("anomalo")}
              className={`payvro-btn min-h-11 cursor-pointer rounded-full px-3 text-xs font-semibold ${
                escenario === "anomalo" ? "bg-orange text-ink" : "border border-line bg-white text-muted hover:text-ink"
              }`}
            >
              Pago anómalo (En revisión)
            </button>
          </div>
        </div>

        <div className="flex min-w-0 flex-col gap-5 p-4 sm:p-6">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="min-w-0">
              <p className="text-sm font-medium text-muted">Pastel de chocolate · Mostrador</p>
              <p className="mt-0.5 font-display text-3xl font-bold tracking-tight text-ink tabular-nums">
                $450.00 <span className="text-sm font-semibold text-muted">MXN</span>
              </p>
            </div>
            <ChipEstado {...vistaEstado} />
          </div>

          <div className="min-h-[214px] min-w-0 rounded-2xl border border-line bg-[#F7F5F0]/80 p-4">
            {paso === 0 ? <EscenaQr /> : null}
            {paso === 1 ? <EscenaVerificacion escenario={escenario} /> : null}
            {paso === 2 ? <EscenaResultado escenario={escenario} /> : null}
          </div>

          <div role="group" aria-label="Pasos del cobro" className="grid min-w-0 grid-cols-3 gap-2">
            {PASOS.map((item) => {
              const activo = paso === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  aria-current={activo ? "step" : undefined}
                  onClick={() => elegirPaso(item.id)}
                  className={`payvro-btn min-h-11 min-w-0 cursor-pointer rounded-xl border px-2 py-2 text-left text-[11px] leading-snug font-bold break-words sm:px-3 sm:text-xs ${
                    activo
                      ? "border-petroleo bg-[#F7F5F0] text-ink shadow-[inset_0_0_0_1px_var(--petroleo)]"
                      : "border-line bg-white text-muted hover:border-ink/30 hover:text-ink"
                  }`}
                >
                  {item.etiqueta}
                </button>
              );
            })}
          </div>

          <div className="border-t border-line pt-4">
            <div className="mb-2 flex items-center justify-between gap-2">
              <span className="text-xs font-semibold text-ink">Bitácora inmutable</span>
              <span className="font-mono text-[11px] text-muted">solo lectura</span>
            </div>
            <ol className="flex flex-wrap gap-1.5">
              {eventosBitacora.map((evento) => (
                <li
                  key={evento.codigo}
                  className={`inline-flex max-w-full items-center gap-1.5 rounded-full border px-2.5 py-1 font-mono text-[11px] font-medium break-all ${
                    evento.activo
                      ? evento.alerta
                        ? "border-[#E9B585] bg-[#FFE4CC] text-[#7A3500]"
                        : "border-[#9CD6D1] bg-[#D6F2F0] text-[#04575F]"
                      : "border-line bg-[#F7F5F0] text-muted/70"
                  }`}
                >
                  <span
                    aria-hidden="true"
                    className={`size-1.5 shrink-0 rounded-full ${
                      evento.activo ? (evento.alerta ? "bg-[#7A3500]" : "bg-petroleo") : "bg-line"
                    }`}
                  />
                  {evento.codigo}
                </li>
              ))}
            </ol>
          </div>
        </div>
      </section>

      <TelefonoCliente paso={paso} escenario={escenario} />
    </div>
  );
}

function TelefonoCliente({ paso, escenario }: { paso: Paso; escenario: Escenario }) {
  return (
    <section aria-label="Lo que ve tu cliente en el celular" className="mx-auto w-full min-w-0 max-w-[272px]">
      <div className="rounded-[2rem] border border-ink/15 bg-[#142B3B] p-[7px] shadow-[0_24px_44px_-28px_rgba(20,43,59,0.55)]">
        <div className="overflow-hidden rounded-[1.55rem] bg-[#F7F5F0]">
          <div className="flex items-center justify-between px-4 pt-2.5 pb-1 text-[10px] font-semibold text-ink/70">
            <span>9:41</span>
            <span aria-hidden="true" className="h-4 w-14 rounded-full bg-ink" />
            <span aria-hidden="true" className="flex gap-1">
              <span className="size-1.5 rounded-full bg-ink/40" />
              <span className="size-1.5 rounded-full bg-ink/40" />
              <span className="size-1.5 rounded-full bg-ink/70" />
            </span>
          </div>

          <div className="bg-petroleo px-4 py-3 text-white">
            <p className="truncate font-display text-sm font-semibold">Dulces Ana — Ejemplo</p>
            <p className="font-mono text-[10px] text-white/80">/pagar/cob_0142</p>
          </div>

          <div className="flex min-h-[292px] flex-col items-center gap-3 px-4 py-5 text-center">
            <p className="font-display text-2xl font-semibold tracking-tight text-ink tabular-nums">
              $450.00 <span className="text-xs font-semibold text-muted">MXN</span>
            </p>
            <PantallaCliente paso={paso} escenario={escenario} />
          </div>
        </div>
      </div>
      <p className="mt-3 text-center text-xs leading-relaxed text-muted">Así lo ve quien paga, en su celular.</p>
    </section>
  );
}

function PantallaCliente({ paso, escenario }: { paso: Paso; escenario: Escenario }) {
  if (paso === 2 && escenario === "exacto") {
    return (
      <div className="payvro-entrada flex flex-col items-center gap-2">
        <span
          aria-hidden="true"
          className="inline-flex size-12 items-center justify-center rounded-full bg-petroleo text-white"
        >
          <svg viewBox="0 0 24 24" className="size-6" fill="none" stroke="currentColor" strokeWidth="2.4">
            <path d="M5 13l4 4L19 7" />
          </svg>
        </span>
        <p className="font-display text-lg font-semibold text-ink">Pago verificado</p>
        <p className="text-xs leading-relaxed text-muted">Dulces Ana — Ejemplo ya recibió tu pago.</p>
      </div>
    );
  }

  if (paso === 2 && escenario === "anomalo") {
    return (
      <div className="payvro-entrada flex flex-col items-center gap-2">
        <span
          aria-hidden="true"
          className="inline-flex size-12 items-center justify-center rounded-full bg-orange text-ink"
        >
          <svg viewBox="0 0 24 24" className="size-6" fill="none" stroke="currentColor" strokeWidth="2.2">
            <path d="M12 8v5M12 16.5h.01" />
            <circle cx="12" cy="12" r="9" />
          </svg>
        </span>
        <p className="font-display text-lg font-semibold text-ink">Estamos revisando tu pago</p>
        <p className="text-xs leading-relaxed text-muted">El negocio te contactará. No hace falta enviar captura.</p>
      </div>
    );
  }

  if (paso === 1) {
    return (
      <div className="payvro-entrada flex flex-col items-center gap-3">
        <div className="relative flex size-16 items-center justify-center">
          <span className="payvro-anillo absolute inset-0 rounded-full border border-petroleo/50" />
          <span className="payvro-anillo absolute inset-1 rounded-full border border-petroleo/30 [animation-delay:280ms]" />
          <Image
            src="/brand/payvro-isotipo-color.svg"
            alt=""
            aria-hidden="true"
            width={28}
            height={28}
            className="payvro-isotipo-pulso size-7"
          />
        </div>
        <p className="text-sm font-semibold text-ink">Verificando en tu banco…</p>
        <p className="text-xs leading-relaxed text-muted">Consulta en vivo. El monto no se puede cambiar.</p>
      </div>
    );
  }

  return (
    <div className="payvro-entrada flex flex-col items-center gap-3">
      <QrMarca tamano="size-28" />
      <p className="text-sm font-semibold text-ink">QR CoDi de monto fijo</p>
      <p className="text-xs leading-relaxed text-muted">Escanéalo en la app de tu banco.</p>
    </div>
  );
}

function QrMarca({ tamano }: { tamano: string }) {
  return (
    <div className={`relative flex ${tamano} items-center justify-center rounded-2xl border border-line bg-white p-2.5`}>
      <svg aria-hidden="true" viewBox="0 0 90 90" className="size-full text-ink">
        {CELDAS_QR.map(([x, y]) => (
          <rect key={`${x}-${y}`} x={x * 10 + 1} y={y * 10 + 1} width="8" height="8" rx="1.6" fill="currentColor" />
        ))}
      </svg>
      <span className="absolute flex size-7 items-center justify-center rounded-md border border-line bg-white">
        <Image
          src="/brand/payvro-isotipo-color.svg"
          alt=""
          aria-hidden="true"
          width={16}
          height={16}
          className="size-4"
        />
      </span>
    </div>
  );
}

function EscenaQr() {
  return (
    <div className="payvro-entrada flex flex-col items-center gap-4 sm:flex-row sm:items-center">
      <QrMarca tamano="size-36 shrink-0" />
      <div className="flex min-w-0 flex-1 flex-col gap-2 text-center sm:text-left">
        <p className="font-display text-base font-bold text-ink">QR CoDi de monto fijo</p>
        <p className="text-sm leading-relaxed text-muted">
          Tu cliente escanea desde la app de su banco. No puede alterar el importe ni enviar una captura vieja.
        </p>
        <span className="inline-flex max-w-full items-center justify-center self-center rounded-lg border border-line bg-white px-2.5 py-1 font-mono text-xs break-all text-petroleo sm:self-start">
          /pagar/cob_0142
        </span>
      </div>
    </div>
  );
}

function EscenaVerificacion({ escenario }: { escenario: Escenario }) {
  const anomalo = escenario === "anomalo";
  const reglas = [
    {
      etiqueta: "Monto exacto",
      valor: anomalo ? "$420.00 ≠ $450.00" : "$450.00 MXN",
      ok: !anomalo,
    },
    {
      etiqueta: "Método de pago",
      valor: "CoDi confirmado",
      ok: true,
    },
    {
      etiqueta: "Cuenta destino",
      valor: "Tu cuenta activa",
      ok: true,
    },
  ];

  return (
    <div className="payvro-entrada flex flex-col gap-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="font-mono text-xs font-semibold text-petroleo">GET api.pey.mx</span>
        <span className="text-xs font-medium text-muted">Consulta autenticada</span>
      </div>
      <ul className="flex flex-col gap-2">
        {reglas.map((regla) => (
          <li
            key={regla.etiqueta}
            className={`flex flex-wrap items-center justify-between gap-2 rounded-xl border px-3 py-2 text-sm ${
              regla.ok ? "border-line bg-white text-ink" : "border-[#E9B585] bg-[#FFE4CC]/60 text-[#7A3500]"
            }`}
          >
            <span className="flex items-center gap-2 font-medium">
              <span
                aria-hidden="true"
                className={`inline-flex size-5 items-center justify-center rounded-full ${
                  regla.ok ? "bg-[#D6F2F0] text-[#04575F]" : "bg-[#F9D5D9] text-[#9B1239]"
                }`}
              >
                {regla.ok ? (
                  <svg viewBox="0 0 16 16" className="size-3" fill="none" stroke="currentColor" strokeWidth="2.4">
                    <path d="M3.5 8.5 6.5 11.5 12.5 5" />
                  </svg>
                ) : (
                  <svg viewBox="0 0 16 16" className="size-3" fill="none" stroke="currentColor" strokeWidth="2.4">
                    <path d="M5 5l6 6M11 5l-6 6" />
                  </svg>
                )}
              </span>
              {regla.etiqueta}
            </span>
            <span className="font-mono text-xs font-semibold tabular-nums">{regla.valor}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

function EscenaResultado({ escenario }: { escenario: Escenario }) {
  if (escenario === "anomalo") {
    return (
      <div className="payvro-entrada flex h-full flex-col justify-center gap-3 rounded-xl border border-[#E9B585] bg-[#FFE4CC]/55 p-4">
        <div className="flex items-center gap-3">
          <span
            aria-hidden="true"
            className="inline-flex size-10 shrink-0 items-center justify-center rounded-full bg-orange text-ink"
          >
            <svg viewBox="0 0 24 24" className="size-5" fill="none" stroke="currentColor" strokeWidth="2.2">
              <path d="M12 8v5M12 16.5h.01" />
              <circle cx="12" cy="12" r="9" />
            </svg>
          </span>
          <div className="min-w-0">
            <p className="font-display text-base font-bold text-[#7A3500]">Cuarentena automática: En revisión</p>
            <p className="text-xs font-medium text-[#7A3500]/90">Diferencia de monto detectada en el servidor</p>
          </div>
        </div>
        <p className="text-sm leading-relaxed text-ink">
          El cobro no se libera en falso. Queda retenido con toda la evidencia para que tú decidas antes de entregar.
        </p>
      </div>
    );
  }

  return (
    <div className="payvro-entrada flex h-full flex-col justify-center gap-3 rounded-xl border border-[#9CD6D1] bg-[#D6F2F0]/55 p-4">
      <div className="flex items-center gap-3">
        <span
          aria-hidden="true"
          className="inline-flex size-10 shrink-0 items-center justify-center rounded-full bg-petroleo text-white"
        >
          <svg viewBox="0 0 24 24" className="size-5" fill="none" stroke="currentColor" strokeWidth="2.4">
            <path d="M5 13l4 4L19 7" />
          </svg>
        </span>
        <div className="min-w-0">
          <p className="font-display text-base font-bold text-ink">Liberado una sola vez</p>
          <p className="text-xs font-semibold text-[#04575F]">Evidencia confirmada directo en api.pey.mx</p>
        </div>
      </div>
      <p className="text-sm leading-relaxed text-ink">
        El servidor confirma monto, método y cuenta antes de liberar, sin depender de capturas de pantalla.
      </p>
    </div>
  );
}
