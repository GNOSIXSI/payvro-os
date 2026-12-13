"use client";

import { useState, useSyncExternalStore } from "react";
import { BotonCopiar } from "@/components/boton-copiar";
import { ChipEstado } from "@/components/chip-estado";
import { LineaDeTiempo, type EntradaBitacora } from "@/components/linea-de-tiempo";
import { Monto } from "@/components/monto";
import { ProgresoEstadoCobro } from "@/components/progreso-estado-cobro";
import { QrCodi } from "@/components/qr-codi";
import { Button } from "@/components/ui/button";
import { estadoParaDueno } from "@/lib/estados";
import type { EstadoCobro } from "@/lib/estados";
import {
  descargarQrPng,
  exportarReciboPdf,
  generarEnlaceWhatsApp,
  generarTextoResumenCobro,
} from "@/lib/exportar-payvro";
import { mensajeDeError } from "@/lib/mensaje-error";
import { textoDeMotivo } from "@/lib/motivos";
import { destinoDeCopia, type DestinoCopia } from "@/lib/url-copia";

export type DetalleCobroDatos = {
  publicId: string;
  folio: number;
  concepto: string;
  montoCentavos: number;
  estado: EstadoCobro;
  intentoActivo: {
    estado: string;
    qrString?: string;
    urlPago?: string;
  } | null;
  pago: { resultado: string } | null;
};

const DESTINO_SERVIDOR: DestinoCopia = {
  disponible: false,
  aviso: "El link de pago aún no está disponible",
};

export function DetalleCobro({
  cobro,
  bitacora,
  onCancelar,
}: {
  cobro: DetalleCobroDatos;
  bitacora: readonly EntradaBitacora[];
  onCancelar?: () => Promise<void>;
}) {
  const vista = estadoParaDueno(cobro.estado);
  const creando = !cobro.intentoActivo || cobro.intentoActivo.estado === "reservado";
  const cancelable = Boolean(onCancelar) && (cobro.estado === "esperando_pago" || cobro.estado === "borrador");
  const qrString = cobro.intentoActivo?.qrString;
  const motivo = cobro.estado === "en_revision" ? textoDeMotivo(cobro.pago?.resultado) : null;
  const destino = useDestino(cobro.publicId, cobro.intentoActivo?.urlPago);
  const urlCompartir = destino.disponible ? destino.texto : undefined;
  const [avisoExport, setAvisoExport] = useState<string | null>(null);
  const [confirmandoCancelar, setConfirmandoCancelar] = useState(false);
  const [cancelando, setCancelando] = useState(false);
  const [errorCancelar, setErrorCancelar] = useState<string | null>(null);

  async function manejarConfirmarCancelar() {
    if (!onCancelar || cancelando) return;
    setErrorCancelar(null);
    setCancelando(true);
    try {
      await onCancelar();
      setConfirmandoCancelar(false);
    } catch (fallo) {
      setErrorCancelar(mensajeDeError(fallo));
    } finally {
      setCancelando(false);
    }
  }

  const datosExport = {
    publicId: cobro.publicId,
    folio: cobro.folio,
    concepto: cobro.concepto,
    montoCentavos: cobro.montoCentavos,
    estadoEtiqueta: vista.etiqueta,
    url: urlCompartir,
    qrValor: qrString,
    bitacora,
  };

  const urlWhatsApp = generarEnlaceWhatsApp(datosExport);

  function manejarDescargarPng() {
    if (!qrString) return;
    const ok = descargarQrPng({
      folio: cobro.folio,
      concepto: cobro.concepto,
      montoCentavos: cobro.montoCentavos,
      qrValor: qrString,
    });
    setAvisoExport(ok ? "QR PNG descargado con marca PAYVRO." : "No se pudo generar la imagen PNG.");
  }

  function manejarExportarPdf() {
    const ok = exportarReciboPdf(datosExport);
    setAvisoExport(
      ok
        ? "Se abrió el recibo PAYVRO listo para guardar en PDF."
        : "Permite ventanas emergentes para abrir el recibo PDF.",
    );
  }

  return (
    <div className="mx-auto flex w-full max-w-5xl min-w-0 flex-col gap-6 sm:gap-8">
      <header className="flex min-w-0 flex-wrap items-start justify-between gap-4 rounded-2xl border border-line bg-tarjeta p-4 sm:p-6">
        <div className="min-w-0 flex-1 space-y-2">
          <div className="flex flex-wrap items-center gap-2.5">
            <span className="font-mono text-xs font-semibold tracking-wide text-petroleo">
              #{cobro.folio}
            </span>
            <div aria-live="polite">
              <ChipEstado {...vista} />
            </div>
          </div>
          <h1 className="break-words font-display text-2xl font-bold tracking-tight text-ink sm:text-3xl">{cobro.concepto}</h1>
          <Monto
            centavos={cobro.montoCentavos}
            className="block font-display text-3xl font-bold tracking-tight text-ink tabular-nums sm:text-4xl"
          />
        </div>

        <div className="grid w-full grid-cols-1 gap-2 sm:flex sm:w-auto sm:flex-wrap sm:items-center">
          <Button type="button" variant="outline" className="min-h-11 w-full gap-2 sm:w-auto" onClick={manejarExportarPdf}>
            <svg viewBox="0 0 24 24" className="size-4" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
              <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8Z" />
              <path d="M14 2v6h6M12 18v-6M9.5 15.5 12 18l2.5-2.5" />
            </svg>
            Exportar PDF
          </Button>
          {cancelable ? (
            confirmandoCancelar ? (
              <div
                role="alertdialog"
                aria-label="Confirmar cancelación del cobro"
                onKeyDown={(evento) => {
                  if (evento.key === "Escape" && !cancelando) {
                    setConfirmandoCancelar(false);
                    setErrorCancelar(null);
                  }
                }}
                className="flex flex-wrap items-center gap-1.5 rounded-lg border border-rose-300/80 bg-rose-50 px-2.5 py-1.5 text-xs dark:border-rose-800/70 dark:bg-rose-950/40 sm:w-auto"
              >
                <span aria-live="polite" className="font-medium text-rose-900 dark:text-rose-100">
                  ¿Cancelar cobro?
                </span>
                <button
                  type="button"
                  disabled={cancelando}
                  onClick={() => void manejarConfirmarCancelar()}
                  className="payvro-btn inline-flex min-h-11 cursor-pointer items-center rounded-md bg-rose-700 px-3 font-semibold text-white hover:bg-rose-800 disabled:opacity-50"
                >
                  {cancelando ? "Cancelando…" : "Sí, cancelar"}
                </button>
                <button
                  type="button"
                  disabled={cancelando}
                  onClick={() => {
                    setConfirmandoCancelar(false);
                    setErrorCancelar(null);
                  }}
                  className="payvro-btn inline-flex min-h-11 cursor-pointer items-center rounded-md px-3 font-medium text-ink hover:bg-white/70 dark:hover:bg-white/10"
                >
                  No
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => setConfirmandoCancelar(true)}
                className="payvro-btn inline-flex min-h-11 w-full cursor-pointer items-center justify-center rounded-md border border-line bg-tarjeta px-3.5 text-sm font-medium text-muted hover:border-rose-300 hover:bg-[#FDECEC] hover:text-[#9F1239] dark:hover:border-rose-800 dark:hover:bg-rose-950/50 dark:hover:text-rose-200 sm:w-auto"
              >
                Cancelar cobro
              </button>
            )
          ) : null}
        </div>
      </header>

      {errorCancelar ? (
        <p role="alert" className="rounded-xl border border-rose-300/80 bg-rose-50 px-4 py-3 text-sm font-medium text-rose-900 dark:border-rose-800/70 dark:bg-rose-950/40 dark:text-rose-100">
          {errorCancelar}
        </p>
      ) : null}

      {cobro.estado === "cancelado" ? (
        <p className="rounded-xl border border-line bg-tarjeta px-4 py-3 text-sm font-medium text-muted">
          Este cobro fue cancelado. Su QR y link de pago ya no aceptan operaciones nuevas.
        </p>
      ) : null}

      {motivo ? (
        <p className="rounded-xl border border-amber-300/70 bg-amber-50 px-4 py-3 text-sm font-medium text-amber-950 dark:border-amber-700/60 dark:bg-amber-950/40 dark:text-amber-100">
          {motivo} No se liberó automáticamente.
        </p>
      ) : null}

      <ProgresoEstadoCobro estado={cobro.estado} audiencia="dueno" />

      <div className="grid min-w-0 gap-4 sm:gap-6 lg:grid-cols-[minmax(0,360px)_minmax(0,1fr)]">
        <section aria-label="QR CoDi y compartir" className="flex min-w-0 flex-col gap-5 rounded-2xl border border-line bg-tarjeta p-4 sm:p-6">
          {creando ? (
            <div className="flex min-h-56 flex-col items-center justify-center gap-3 rounded-xl border border-dashed border-line bg-fondo/60 p-6 text-center">
              <span className="size-3 rounded-full bg-petroleo payvro-isotipo-pulso" aria-hidden="true" />
              <p className="text-sm font-medium text-muted">Creando el QR CoDi…</p>
            </div>
          ) : qrString ? (
            <MostrarQr valor={qrString} onDescargarPng={manejarDescargarPng} />
          ) : null}

          <div className="grid grid-cols-2 gap-2.5 border-t border-line pt-4 [&>p]:col-span-2">
            <p className="text-xs font-semibold tracking-wide text-muted uppercase">Compartir cobro</p>

            {destino.disponible ? (
              <BotonCopiar etiqueta={destino.etiqueta} obtenerTexto={() => destino.texto} />
            ) : (
              <div className="col-span-2 flex flex-col gap-1.5">
                <Button type="button" disabled className="min-h-11">
                  Copiar link
                </Button>
                <p className="text-xs text-muted">{destino.aviso}</p>
              </div>
            )}

            <a
              href={urlWhatsApp}
              target="_blank"
              rel="noopener noreferrer"
              className="payvro-btn col-span-2 inline-flex min-h-11 items-center justify-center gap-2 rounded-lg border border-codi/40 bg-codi/10 px-3 text-sm font-semibold text-ink hover:border-codi hover:bg-codi/18 sm:px-4"
            >
              <svg viewBox="0 0 24 24" className="size-4 text-codi" aria-hidden="true" fill="currentColor">
                <path d="M12.04 2a9.9 9.9 0 0 0-8.57 14.86L2 22l5.3-1.39A9.92 9.92 0 1 0 12.04 2Zm5.78 14.02c-.24.68-1.41 1.3-1.95 1.38-.5.07-1.14.1-1.84-.12-.43-.14-.98-.32-1.68-.62-2.96-1.28-4.89-4.27-5.04-4.47-.15-.2-1.2-1.6-1.2-3.05s.76-2.16 1.03-2.46c.27-.3.59-.37.78-.37h.57c.18 0 .43-.07.67.51.24.59.84 2.04.91 2.19.07.15.12.32.02.52-.1.2-.15.32-.29.5-.15.17-.31.38-.44.51-.15.15-.3.31-.13.61.17.3.76 1.25 1.63 2.02 1.12 1 2.06 1.31 2.36 1.46.3.15.47.12.64-.07.17-.2.74-.86.93-1.15.2-.3.4-.25.67-.15.27.1 1.72.81 2.02.96.3.15.49.22.56.34.07.12.07.72-.17 1.4Z" />
              </svg>
              Enviar por WhatsApp
            </a>

            <BotonCopiar
              etiqueta="Copiar resumen"
              obtenerTexto={() => generarTextoResumenCobro(datosExport)}
            />

            {avisoExport ? (
              <p className="text-xs font-medium text-petroleo" role="status">
                {avisoExport}
              </p>
            ) : null}
          </div>
        </section>

        <section className="flex min-w-0 flex-col gap-4 rounded-2xl border border-line bg-tarjeta p-4 sm:p-6">
          <div className="flex min-w-0 flex-wrap items-center justify-between gap-2">
            <h2 className="font-display text-lg font-semibold text-ink">Bitácora de verificación</h2>
            <span className="break-all font-mono text-xs text-muted">{cobro.publicId}</span>
          </div>
          <LineaDeTiempo entradas={bitacora} />
        </section>
      </div>
    </div>
  );
}

function MostrarQr({ valor, onDescargarPng }: { valor: string; onDescargarPng: () => void }) {
  const [visible, setVisible] = useState(true);
  return (
    <div className="flex flex-col items-center gap-4">
      {visible ? (
        <div className="w-full rounded-2xl border border-line bg-white p-4">
          <QrCodi valor={valor} caption="Escanea con la app de tu banco para pagar con CoDi" />
        </div>
      ) : null}
      <div className="grid w-full grid-cols-2 gap-2">
        <Button type="button" variant="outline" className="min-h-11 px-2 text-xs" onClick={onDescargarPng}>
          Descargar QR (PNG)
        </Button>
        <Button type="button" variant="ghost" className="min-h-11 px-2 text-xs" onClick={() => setVisible((hoy) => !hoy)}>
          {visible ? "Ocultar QR" : "Mostrar QR"}
        </Button>
      </div>
    </div>
  );
}

function useDestino(publicId: string, urlPago: string | undefined): DestinoCopia {
  return useSyncExternalStore(
    suscribirNada,
    () => destinoDeCopia(publicId, urlPago),
    () => DESTINO_SERVIDOR,
  );
}

function suscribirNada(): () => void {
  return () => {};
}
