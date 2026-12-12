"use client";

import Image from "next/image";
import { useEffect, useState } from "react";
import { ChipEstado } from "@/components/chip-estado";
import { estadoParaDueno } from "@/lib/estados";

type Paso = 0 | 1 | 2;
type Escenario = "exacto" | "anomalo";

const PASOS: ReadonlyArray<{ id: Paso; etiqueta: string; corto: string }> = [
  { id: 0, etiqueta: "1. QR CoDi", corto: "Monto fijo" },
  { id: 1, etiqueta: "2. api.pey.mx", corto: "Verificación" },
  { id: 2, etiqueta: "3. Resultado", corto: "Liberación" },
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
  const [reproduciendo, setReproduciendo] = useState(true);

  useEffect(() => {
    if (!reproduciendo) return;
    if (typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      return;
    }
    const temporizador = window.setInterval(() => {
      setPaso((actual) => ((actual + 1) % 3) as Paso);
    }, 3200);
    return () => window.clearInterval(temporizador);
  }, [reproduciendo]);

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
    setReproduciendo(false);
    setPaso(siguiente);
  }

  function elegirEscenario(siguiente: Escenario) {
    setEscenario(siguiente);
    setReproduciendo(false);
    setPaso(siguiente === "anomalo" ? 2 : 0);
  }

  return (
    <section
      aria-label="Vista previa interactiva de un cobro en PAYVRO OS"
      className="payvro-entrada relative w-full overflow-hidden rounded-3xl border border-line bg-white shadow-[0_28px_50px_-34px_rgba(20,43,59,0.42)]"
    >
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line bg-paper/70 px-4 py-3 sm:px-5">
        <div className="flex items-center gap-2.5">
          <Image
            src="/brand/payvro-isotipo-color.svg"
            alt=""
            aria-hidden="true"
            width={22}
            height={22}
            className="size-[22px] shrink-0"
          />
          <span className="font-mono text-xs font-semibold text-muted">Cobro #0142</span>
        </div>

        <div className="flex items-center gap-1.5">
          <div
            role="group"
            aria-label="Escenario de demostración"
            className="inline-flex rounded-full border border-line bg-white p-0.5 text-xs font-semibold"
          >
            <button
              type="button"
              aria-pressed={escenario === "exacto"}
              onClick={() => elegirEscenario("exacto")}
              className={`payvro-btn cursor-pointer rounded-full px-2.5 py-1 ${
                escenario === "exacto" ? "bg-ink text-white" : "text-muted hover:text-ink"
              }`}
            >
              Pago exacto
            </button>
            <button
              type="button"
              aria-pressed={escenario === "anomalo"}
              onClick={() => elegirEscenario("anomalo")}
              className={`payvro-btn cursor-pointer rounded-full px-2.5 py-1 ${
                escenario === "anomalo" ? "bg-orange text-ink" : "text-muted hover:text-ink"
              }`}
            >
              Pago anómalo
            </button>
          </div>

          <button
            type="button"
            aria-label={reproduciendo ? "Pausar vista previa" : "Reanudar vista previa"}
            aria-pressed={!reproduciendo}
            onClick={() => setReproduciendo((actual) => !actual)}
            className="payvro-btn inline-flex size-8 cursor-pointer items-center justify-center rounded-full border border-line bg-white text-ink hover:border-ink"
          >
            {reproduciendo ? (
              <svg aria-hidden="true" viewBox="0 0 16 16" className="size-3.5" fill="currentColor">
                <rect x="3.5" y="3" width="3" height="10" rx="1" />
                <rect x="9.5" y="3" width="3" height="10" rx="1" />
              </svg>
            ) : (
              <svg aria-hidden="true" viewBox="0 0 16 16" className="size-3.5" fill="currentColor">
                <path d="M4.5 3.2 12.5 8l-8 4.8V3.2Z" />
              </svg>
            )}
          </button>
        </div>
      </div>

      <div className="flex flex-col gap-5 p-4 sm:p-6">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="min-w-0">
            <p className="text-sm font-medium text-muted">Pastel de chocolate · Mostrador</p>
            <p className="mt-0.5 font-display text-3xl font-bold tracking-tight text-ink tabular-nums">
              $450.00 <span className="text-sm font-semibold text-muted">MXN</span>
            </p>
          </div>
          <ChipEstado {...vistaEstado} />
        </div>

        <div className="min-h-[214px] rounded-2xl border border-line bg-paper/55 p-4">
          {paso === 0 ? <EscenaQr /> : null}
          {paso === 1 ? <EscenaVerificacion escenario={escenario} /> : null}
          {paso === 2 ? <EscenaResultado escenario={escenario} /> : null}
        </div>

        <div role="tablist" aria-label="Pasos del cobro" className="grid grid-cols-3 gap-2">
          {PASOS.map((item) => {
            const activo = paso === item.id;
            return (
              <button
                key={item.id}
                type="button"
                role="tab"
                aria-selected={activo}
                onClick={() => elegirPaso(item.id)}
                className={`payvro-btn flex cursor-pointer flex-col items-start rounded-xl border px-3 py-2 text-left ${
                  activo
                    ? "border-petroleo bg-paper text-ink shadow-[inset_0_0_0_1px_var(--petroleo)]"
                    : "border-line bg-white text-muted hover:border-ink/40 hover:text-ink"
                }`}
              >
                <span className="text-xs font-bold leading-tight text-ink">{item.etiqueta}</span>
                <span className="text-[11px] leading-tight text-muted">
                  {item.id === 2 && escenario === "anomalo" ? "En revisión" : item.corto}
                </span>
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
                className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 font-mono text-[11px] font-medium transition-colors duration-200 ${
                  evento.activo
                    ? evento.alerta
                      ? "border-[#E9B585] bg-[#FFE4CC] text-[#7A3500]"
                      : "border-[#9CD6D1] bg-[#D6F2F0] text-[#04575F]"
                    : "border-line bg-paper/60 text-muted/70"
                }`}
              >
                <span
                  aria-hidden="true"
                  className={`size-1.5 rounded-full ${
                    evento.activo
                      ? evento.alerta
                        ? "bg-[#7A3500]"
                        : "bg-petroleo"
                      : "bg-line"
                  }`}
                />
                {evento.codigo}
              </li>
            ))}
          </ol>
        </div>
      </div>
    </section>
  );
}

function EscenaQr() {
  return (
    <div className="payvro-entrada flex flex-col items-center gap-4 sm:flex-row sm:items-center">
      <div className="relative flex size-36 shrink-0 items-center justify-center rounded-2xl border border-line bg-white p-3 shadow-xs">
        <svg aria-hidden="true" viewBox="0 0 90 90" className="size-full text-ink">
          {CELDAS_QR.map(([x, y]) => (
            <rect
              key={`${x}-${y}`}
              x={x * 10 + 1}
              y={y * 10 + 1}
              width="8"
              height="8"
              rx="1.6"
              fill="currentColor"
            />
          ))}
        </svg>
        <div className="absolute flex size-9 items-center justify-center rounded-lg border border-line bg-white p-1.5 shadow-xs">
          <Image
            src="/brand/payvro-isotipo-color.svg"
            alt=""
            aria-hidden="true"
            width={22}
            height={22}
            className="payvro-isotipo-pulso size-[22px]"
          />
        </div>
      </div>

      <div className="flex min-w-0 flex-1 flex-col gap-2 text-center sm:text-left">
        <p className="font-display text-base font-bold text-ink">QR CoDi de monto fijo</p>
        <p className="text-sm leading-relaxed text-muted">
          Tu cliente escanea desde la app de su banco. No puede alterar el importe ni enviar una captura vieja.
        </p>
        <span className="inline-flex items-center justify-center gap-1.5 self-center rounded-lg border border-line bg-white px-2.5 py-1 font-mono text-xs text-petroleo sm:self-start">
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
      <div className="flex items-center justify-between gap-2">
        <span className="font-mono text-xs font-semibold text-petroleo">GET api.pey.mx</span>
        <span className="text-xs font-medium text-muted">Consulta autenticada</span>
      </div>
      <ul className="flex flex-col gap-2">
        {reglas.map((regla) => (
          <li
            key={regla.etiqueta}
            className={`flex items-center justify-between gap-2 rounded-xl border px-3 py-2 text-sm ${
              regla.ok
                ? "border-line bg-white text-ink"
                : "border-[#E9B585] bg-[#FFE4CC]/60 text-[#7A3500]"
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
          <div>
            <p className="font-display text-base font-bold text-[#7A3500]">
              Cuarentena automática: En revisión
            </p>
            <p className="text-xs font-medium text-[#7A3500]/90">
              Diferencia de monto detectada en el servido
            </p>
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
        <div>
          <p className="font-display text-base font-bold text-ink">Liberado una sola vez</p>
          <p className="text-xs font-semibold text-[#04575F]">
            Evidencia confirmada directo en api.pey.mx
          </p>
        </div>
      </div>
      <p className="text-sm leading-relaxed text-ink">
        Entregas el pedido con certeza total. Sin revisar capturas de WhatsApp ni abrir tu app bancaria en cada venta.
      </p>
    </div>
  );
}
