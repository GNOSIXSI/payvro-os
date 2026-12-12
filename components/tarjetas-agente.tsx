"use client";

import Link from "next/link";
import { ChipEstado } from "@/components/chip-estado";
import { Monto } from "@/components/monto";
import { esEstadoCobro, estadoParaDueno } from "@/lib/estados";
import { exportarCortePdf } from "@/lib/exportar-payvro";
import { textoDeEvento, textoDeMotivo } from "@/lib/motivos";
import { formatoFechaHora } from "@/lib/tiempo";

export type DatosAgente =
  | {
      tipo: "resumen_hoy";
      verificadoHoyCentavos: number;
      porLiberar: number;
      enRevision: number;
      esperandoPago: number;
      liberadosTotal: number;
      totalCobros: number;
      ultimoCobro?: {
        publicId: string;
        folio: number;
        concepto: string;
        montoCentavos: number;
        estado: string;
      };
    }
  | {
      tipo: "cobros_revision";
      total: number;
      items: Array<{
        publicId: string;
        folio: number;
        concepto: string;
        montoCentavos: number;
        motivo?: string;
        creadoEn: number;
      }>;
    }
  | {
      tipo: "estado_sistema";
      modo: "demo" | "live";
      nombreNegocio: string;
      cuentaLista: boolean;
      estadoCuentaPey: string;
      cobrosPausados: boolean;
      cuentaVigenciaHasta?: number;
    }
  | {
      tipo: "borrador_cobro";
      concepto: string;
      montoCentavos: number;
      montoTexto: string;
      urlNuevo: string;
      valido: boolean;
    }
  | {
      tipo: "bitacora_reciente";
      items: Array<{
        publicId: string;
        seq: number;
        tipo: string;
        cobroPublicId?: string;
        folio?: number;
        motivo?: string;
        en: number;
      }>;
    }
  | {
      tipo: "guia";
      sugerencias: Array<{
        etiqueta: string;
        consulta: string;
      }>;
    };

export function TarjetaDatosAgente({
  datos,
  onSugerencia,
}: {
  datos: DatosAgente;
  onSugerencia: (consulta: string) => void;
}) {
  if (datos.tipo === "resumen_hoy") {
    return <TarjetaResumenHoy datos={datos} />;
  }
  if (datos.tipo === "cobros_revision") {
    return <TarjetaCobrosRevision datos={datos} />;
  }
  if (datos.tipo === "estado_sistema") {
    return <TarjetaEstadoSistema datos={datos} />;
  }
  if (datos.tipo === "borrador_cobro") {
    return <TarjetaBorradorCobro datos={datos} />;
  }
  if (datos.tipo === "bitacora_reciente") {
    return <TarjetaBitacora datos={datos} />;
  }
  return (
    <div className="mt-3 flex flex-wrap gap-2">
      {datos.sugerencias.map((sug) => (
        <button
          key={sug.consulta}
          type="button"
          onClick={() => onSugerencia(sug.consulta)}
          className="payvro-btn inline-flex min-h-9 cursor-pointer items-center rounded-full border border-line bg-paper px-3 text-xs font-semibold text-ink hover:border-petroleo hover:text-petroleo"
        >
          {sug.etiqueta}
        </button>
      ))}
    </div>
  );
}

function TarjetaResumenHoy({ datos }: { datos: Extract<DatosAgente, { tipo: "resumen_hoy" }> }) {
  const ultimo = datos.ultimoCobro;
  return (
    <div className="mt-3 flex flex-col gap-3 rounded-xl border border-line bg-fondo/80 p-3.5">
      <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3">
        <div className="rounded-lg border border-line bg-tarjeta p-2.5">
          <p className="text-[11px] font-medium text-muted">Cobrado hoy</p>
          <p className="mt-1 font-display text-base font-bold text-ink tabular-nums">
            <Monto centavos={datos.verificadoHoyCentavos} />
          </p>
        </div>
        <div className="rounded-lg border border-line bg-tarjeta p-2.5">
          <p className="text-[11px] font-medium text-muted">Esperando pago</p>
          <p className="mt-1 font-display text-base font-bold text-ink tabular-nums">{datos.esperandoPago}</p>
        </div>
        <div
          className={
            datos.enRevision > 0
              ? "col-span-2 rounded-lg border border-amber-400/60 bg-amber-50 p-2.5 dark:border-amber-700/60 dark:bg-amber-950/35 sm:col-span-1"
              : "col-span-2 rounded-lg border border-line bg-tarjeta p-2.5 sm:col-span-1"
          }
        >
          <p className={datos.enRevision > 0 ? "text-[11px] font-medium text-amber-900 dark:text-amber-200" : "text-[11px] font-medium text-muted"}>
            En revisión
          </p>
          <p
            className={
              datos.enRevision > 0
                ? "mt-1 font-display text-base font-bold text-amber-900 dark:text-amber-100 tabular-nums"
                : "mt-1 font-display text-base font-bold text-ink tabular-nums"
            }
          >
            {datos.enRevision}
          </p>
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-line/70 pt-2.5 text-xs text-muted">
        <span className="tabular-nums">
          Total registrados: <strong className="text-ink">{datos.totalCobros}</strong> · Liberados:{" "}
          <strong className="text-ink">{datos.liberadosTotal}</strong>
        </span>
        <div className="flex items-center gap-3">
          {ultimo ? (
            <button
              type="button"
              aria-label="Descargar resumen en PDF"
              onClick={() => {
                exportarCortePdf(
                  [
                    {
                      folio: ultimo.folio,
                      concepto: ultimo.concepto,
                      montoCentavos: ultimo.montoCentavos,
                      estadoEtiqueta: esEstadoCobro(ultimo.estado) ? estadoParaDueno(ultimo.estado).etiqueta : ultimo.estado,
                      creadoEn: Date.now(),
                    },
                  ],
                  "Resumen del Agente",
                );
              }}
              className="payvro-btn cursor-pointer font-semibold text-petroleo hover:underline dark:text-[#7BF4EF]"
            >
              ↓ Resumen PDF
            </button>
          ) : null}
          <Link href="/panel/cobros" className="font-semibold text-petroleo hover:underline dark:text-[#7BF4EF]">
            Abrir Cobros →
          </Link>
        </div>
      </div>

      {ultimo ? (
        <Link
          href={`/panel/cobros/${ultimo.publicId}`}
          className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-line bg-tarjeta px-3 py-2 text-xs hover:border-petroleo dark:hover:border-[#00B8B2]"
        >
          <span className="min-w-0 truncate font-medium text-ink">
            Último: <strong className="text-petroleo">#{ultimo.folio}</strong> · {ultimo.concepto}
          </span>
          <span className="flex items-center gap-2">
            <Monto centavos={ultimo.montoCentavos} className="font-semibold tabular-nums" />
            {esEstadoCobro(ultimo.estado) ? (
              <ChipEstado {...estadoParaDueno(ultimo.estado)} />
            ) : null}
          </span>
        </Link>
      ) : null}
    </div>
  );
}

function TarjetaCobrosRevision({ datos }: { datos: Extract<DatosAgente, { tipo: "cobros_revision" }> }) {
  if (datos.items.length === 0) {
    return (
      <div className="mt-3 flex items-center gap-2 rounded-xl border border-[#B9E4E1] bg-[#E8F8F7] px-3.5 py-2.5 text-xs font-semibold text-[#04575F]">
        <span aria-hidden="true" className="size-2 rounded-full bg-current" />
        Cuarentena limpia: 0 cobros en revisión.
      </div>
    );
  }
  return (
    <ul className="mt-3 flex flex-col gap-2">
      {datos.items.map((item) => (
        <li key={item.publicId}>
          <Link
            href={`/panel/cobros/${item.publicId}`}
            className="flex flex-col gap-1.5 rounded-xl border border-[#E39652] bg-[#FFF8F1] p-3 hover:border-[#7A3500]"
          >
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-bold text-[#7A3500]">
                #{item.folio} · {item.concepto}
              </span>
              <Monto centavos={item.montoCentavos} className="text-xs font-bold text-ink tabular-nums" />
            </div>
            <p className="text-xs text-[#7A3500]">
              {textoDeMotivo(item.motivo) ?? "Pago detenido en cuarentena para revisión."}
            </p>
          </Link>
        </li>
      ))}
    </ul>
  );
}

function TarjetaEstadoSistema({ datos }: { datos: Extract<DatosAgente, { tipo: "estado_sistema" }> }) {
  return (
    <div className="mt-3 flex flex-col gap-3 rounded-xl border border-line bg-fondo/80 p-3.5">
      <div className="flex flex-wrap gap-2 text-xs font-semibold">
        <span className="inline-flex items-center gap-1.5 rounded-full border border-line bg-tarjeta px-3 py-1 text-ink">
          Modo: {datos.modo === "live" ? "LIVE" : "DEMO"}
        </span>
        <span
          className={
            datos.cuentaLista
              ? "inline-flex items-center gap-1.5 rounded-full border border-petroleo/35 bg-petroleo/10 px-3 py-1 text-petroleo dark:text-[#7BF4EF]"
              : "inline-flex items-center gap-1.5 rounded-full border border-amber-400/60 bg-amber-50 px-3 py-1 text-amber-900 dark:bg-amber-950/40 dark:text-amber-200"
          }
        >
          <span aria-hidden="true" className="size-1.5 rounded-full bg-current" />
          Cuenta en pey: {datos.cuentaLista ? "lista" : "en validación"}
        </span>
        <span
          className={
            datos.cobrosPausados
              ? "inline-flex items-center gap-1.5 rounded-full border border-amber-400/60 bg-amber-50 px-3 py-1 text-amber-900 dark:bg-amber-950/40 dark:text-amber-200"
              : "inline-flex items-center gap-1.5 rounded-full border border-line bg-tarjeta px-3 py-1 text-ink"
          }
        >
          {datos.cobrosPausados ? "Cobros pausados" : "Cobros activos"}
        </span>
      </div>
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-muted">
        <span>Negocio: {datos.nombreNegocio}</span>
        <Link href="/panel/ajustes" className="font-semibold text-petroleo hover:underline">
          Ir a Ajustes →
        </Link>
      </div>
    </div>
  );
}

function TarjetaBorradorCobro({ datos }: { datos: Extract<DatosAgente, { tipo: "borrador_cobro" }> }) {
  if (!datos.valido) {
    return (
      <div className="mt-3">
        <Link
          href="/panel/nuevo"
          className="payvro-btn inline-flex min-h-10 items-center rounded-lg border border-line bg-fondo px-3.5 text-xs font-semibold text-ink hover:border-petroleo"
        >
          Abrir formulario de Nuevo cobro →
        </Link>
      </div>
    );
  }
  return (
    <div className="mt-3 flex flex-col gap-3 rounded-xl border border-petroleo/35 bg-petroleo/8 p-4 dark:bg-petroleo/15">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <div className="min-w-0">
          <p className="text-[11px] font-semibold uppercase tracking-wide text-petroleo dark:text-[#7BF4EF]">Borrador listo</p>
          <p className="mt-0.5 text-sm font-semibold text-ink">{datos.concepto}</p>
        </div>
        <p className="font-display text-xl font-bold text-ink tabular-nums">
          <Monto centavos={datos.montoCentavos} />
        </p>
      </div>
      <Link
        href={datos.urlNuevo}
        className="payvro-btn inline-flex min-h-10 items-center justify-center gap-1.5 rounded-lg bg-petroleo px-4 text-xs font-semibold text-white hover:bg-ink"
      >
        Abrir cobro prellenado
        <span aria-hidden="true">→</span>
      </Link>
    </div>
  );
}

function TarjetaBitacora({ datos }: { datos: Extract<DatosAgente, { tipo: "bitacora_reciente" }> }) {
  if (datos.items.length === 0) {
    return (
      <p className="mt-3 rounded-xl border border-line bg-fondo/80 px-3.5 py-2.5 text-xs text-muted">
        Sin eventos todavía en la bitácora.
      </p>
    );
  }
  return (
    <ol className="mt-3 flex flex-col gap-1.5 rounded-xl border border-line bg-fondo/70 p-3">
      {datos.items.map((item) => {
        const notaEvento = textoDeEvento(item.tipo) ?? textoDeMotivo(item.motivo);
        return (
          <li key={item.publicId} className="flex flex-wrap items-center justify-between gap-2 rounded-lg bg-tarjeta px-3 py-2 text-xs">
            <div className="flex min-w-0 items-center gap-2">
              <span className="font-mono text-[11px] font-semibold text-muted tabular-nums">#{item.seq}</span>
              <span className="font-mono font-semibold text-ink">{item.tipo}</span>
              {item.cobroPublicId && item.folio !== undefined ? (
                <Link href={`/panel/cobros/${item.cobroPublicId}`} className="font-semibold text-petroleo hover:underline">
                  Cobro #{item.folio}
                </Link>
              ) : null}
              {notaEvento ? <span className="text-muted">· {notaEvento}</span> : null}
            </div>
            <time className="text-[11px] text-muted tabular-nums">{formatoFechaHora(item.en)}</time>
          </li>
        );
      })}
    </ol>
  );
}
