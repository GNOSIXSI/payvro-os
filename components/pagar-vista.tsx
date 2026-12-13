"use client";

import { useMutation } from "convex/react";
import { useState } from "react";
import { ChipEstado } from "@/components/chip-estado";
import { EtiquetaDemo } from "@/components/etiqueta-demo";
import { MensajeOperacion } from "@/components/mensaje-operacion";
import { Monto } from "@/components/monto";
import { ProgresoEstadoCobro } from "@/components/progreso-estado-cobro";
import { QrCodi } from "@/components/qr-codi";
import { Button } from "@/components/ui/button";
import { api } from "@/convex/_generated/api";
import { colorTextoMarca } from "@/lib/contraste";
import { vistaPagadorPorEtiqueta, type EstadoCobro, type VistaEstado } from "@/lib/estados";
import { mensajeDeError } from "@/lib/mensaje-error";

export type CobroPublicoVista = {
  negocio: { nombre: string; colorMarca: string };
  folio: number;
  concepto: string;
  montoCentavos: number;
  estadoVisible: string;
  qrString?: string;
  urlPago?: string;
  modo: "demo" | "live";
};

export function PagarVista({ cobro, publicId }: { cobro: CobroPublicoVista; publicId: string }) {
  const vista = vistaPagadorPorEtiqueta(cobro.estadoVisible);
  const estado = estadoProgresoPagador(cobro.estadoVisible);
  return (
    <div className="min-h-screen min-w-0 bg-paper">
      <Encabezado cobro={cobro} />
      <div aria-live="polite">
        <div className="px-4 pt-4 sm:px-6">
          <ProgresoEstadoCobro estado={estado} audiencia="pagador" compacto />
        </div>
        <CuerpoEstado cobro={cobro} publicId={publicId} vista={vista} />
      </div>
    </div>
  );
}

function CuerpoEstado({
  cobro,
  publicId,
  vista,
}: {
  cobro: CobroPublicoVista;
  publicId: string;
  vista: VistaEstado;
}) {
  if (cobro.estadoVisible === "Pago verificado") {
    return <PagarVerificado cobro={cobro} />;
  }
  if (cobro.estadoVisible === "Estamos revisando tu pago") {
    return <PagarRevision cobro={cobro} />;
  }
  if (cobro.estadoVisible === "Esperando pago") {
    return <PagarEsperando cobro={cobro} publicId={publicId} vista={vista} />;
  }
  return <PagarCerrado />;
}

function estadoProgresoPagador(etiqueta: string): EstadoCobro {
  if (etiqueta === "Esperando pago") return "esperando_pago";
  if (etiqueta === "Pago verificado") return "pagado_verificado";
  if (etiqueta === "Estamos revisando tu pago") return "en_revision";
  return "expirado";
}

export function PagarAusente() {
  return (
    <main className="mx-auto flex min-h-screen max-w-lg flex-col items-center justify-center gap-4 px-6 text-center">
      <h1 className="text-lg text-ink">Este cobro no existe o ya no está disponible.</h1>
    </main>
  );
}

function Encabezado({ cobro }: { cobro: CobroPublicoVista }) {
  return (
    <header
      className="flex min-w-0 items-center justify-between gap-3 px-4 py-4 sm:px-6"
      style={{
        backgroundColor: cobro.negocio.colorMarca,
        color: colorTextoMarca(cobro.negocio.colorMarca),
      }}
    >
      <h1 className="min-w-0 break-words font-display text-lg font-semibold">{cobro.negocio.nombre}</h1>
      {cobro.modo === "demo" ? <EtiquetaDemo /> : null}
    </header>
  );
}

function PagarVerificado({ cobro }: { cobro: CobroPublicoVista }) {
  return (
    <main className="mx-auto flex w-full max-w-lg min-w-0 flex-col items-center gap-4 px-4 py-8 text-center sm:px-6 sm:py-12">
      <span aria-hidden="true" className="text-5xl text-petroleo">
        ✓
      </span>
      <h2 className="font-display text-3xl font-semibold text-ink">Pago verificado</h2>
      <p className="text-ink">{cobro.negocio.nombre} ya recibió tu pago.</p>
    </main>
  );
}

function PagarRevision({ cobro }: { cobro: CobroPublicoVista }) {
  return (
    <main className="mx-auto flex w-full max-w-lg min-w-0 flex-col gap-4 px-4 py-8 sm:px-6 sm:py-12">
      <p className="text-lg text-ink">
        Estamos revisando tu pago. {cobro.negocio.nombre} te contactará.
      </p>
    </main>
  );
}

function PagarCerrado() {
  return (
    <main className="mx-auto flex w-full max-w-lg min-w-0 flex-col gap-4 px-4 py-8 sm:px-6 sm:py-12">
      <p className="text-lg text-ink">Este cobro ya no está disponible.</p>
    </main>
  );
}

function PagarEsperando({
  cobro,
  publicId,
  vista,
}: {
  cobro: CobroPublicoVista;
  publicId: string;
  vista: VistaEstado;
}) {
  return (
    <main className="mx-auto flex w-full max-w-lg min-w-0 flex-col gap-5 px-4 py-6 sm:gap-6 sm:px-6 sm:py-8">
      <Monto centavos={cobro.montoCentavos} className="break-words font-display text-4xl font-semibold sm:text-5xl" />
      <p className="text-sm text-muted">#{cobro.folio}</p>
      <p className="text-ink">{cobro.concepto}</p>
      <ChipEstado {...vista} />
      <QrYLink cobro={cobro} />
      {cobro.modo === "demo" ? (
        <div className="grid gap-2 sm:grid-cols-2">
          <SimularPago publicId={publicId} variante="exacto" etiqueta="Simular pago" />
          <SimularPago
            publicId={publicId}
            variante="monto_distinto"
            etiqueta="Simular pago con diferencia"
          />
        </div>
      ) : null}
    </main>
  );
}

function QrYLink({ cobro }: { cobro: CobroPublicoVista }) {
  return (
    <>
      {cobro.qrString ? (
        <QrCodi
          valor={cobro.qrString}
          caption={`Escanea con la app de tu banco para pagar. El dinero va directo a ${cobro.negocio.nombre}.`}
        />
      ) : null}
      {cobro.urlPago ? (
        <a
          href={cobro.urlPago}
          className="inline-flex min-h-11 items-center justify-center rounded-md bg-petroleo px-4 text-sm font-semibold text-white hover:bg-ink"
        >
          Pagar con link
        </a>
      ) : null}
    </>
  );
}

function SimularPago({
  publicId,
  variante,
  etiqueta,
}: {
  publicId: string;
  variante: "exacto" | "monto_distinto";
  etiqueta: string;
}) {
  const simular = useMutation(api.demo.simularPago);
  const [pendiente, setPendiente] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function lanzar() {
    setError(null);
    setPendiente(true);
    try {
      await simular({ publicId, variante });
    } catch (fallo) {
      setError(mensajeDeError(fallo));
    } finally {
      setPendiente(false);
    }
  }

  return (
    <div className="flex flex-col gap-3">
      <Button type="button" variant="outline" className="min-h-11 w-full px-3 text-sm" disabled={pendiente} onClick={() => void lanzar()}>
        {pendiente ? "Verificando con pey…" : etiqueta}
      </Button>
      {error ? <MensajeOperacion texto={error} /> : null}
    </div>
  );
}
