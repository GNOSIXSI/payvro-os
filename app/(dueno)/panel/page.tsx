"use client";

import Link from "next/link";
import { useQuery } from "convex/react";
import { EsqueletoInicio } from "@/components/esqueletos-panel";
import { ConfiguraConvex } from "@/components/configura-convex";
import { GraficaIngresos } from "@/components/grafica-ingresos";
import { Monto } from "@/components/monto";
import { TablaCobros, type CobroLista } from "@/components/tabla-cobros";
import { TarjetaResumen } from "@/components/tarjeta-resumen";
import { SuscripcionesCobros, useSerieCobros } from "@/components/use-cobros-panel";
import { api } from "@/convex/_generated/api";
import { HAY_CONVEX } from "@/lib/hay-convex";
import { agrupaPorCreacion, rotuloIngresos, serieIngresos } from "@/lib/serie";

type ResumenDia = {
  verificadoHoyCentavos: number;
  porLiberar: number;
  enRevision: number;
};

type NegocioPanel = {
  nombre: string;
  modo: "demo" | "live";
  cuentaLista: boolean;
  cobrosPausados: boolean;
};

const MAX_RECIENTES_INICIO = 5;

export default function PanelPage() {
  const negocio = useQuery(api.negocio.obtener, HAY_CONVEX ? {} : "skip");
  const resumenRemoto = useQuery(api.cobros.resumenDelDia, HAY_CONVEX ? {} : "skip");
  const serie = useSerieCobros();

  if (!HAY_CONVEX) {
    return <ConfiguraConvex />;
  }

  return (
    <>
      <SuscripcionesCobros cursores={serie.cursores} onPagina={serie.reportar} />
      {negocio === undefined || resumenRemoto === undefined || !serie.estado.completo ? (
        <EsqueletoInicio />
      ) : (
        <InicioListo
          negocio={negocio ?? undefined}
          resumen={resumenRemoto}
          filas={serie.estado.filas}
          parcial={serie.estado.parcial}
        />
      )}
    </>
  );
}

function InicioListo({
  negocio,
  resumen,
  filas,
  parcial,
}: {
  negocio: NegocioPanel | undefined;
  resumen: ResumenDia;
  filas: readonly CobroLista[];
  parcial: boolean;
}) {
  const rotulo = rotuloIngresos({ porCreacion: agrupaPorCreacion(filas), parcial });
  const recientes = filas.slice(0, MAX_RECIENTES_INICIO);
  const nombre = negocio?.nombre?.trim() || "";
  const nombrePersonalizado = nombre.length > 0 && nombre !== "PAYVRO" && nombre !== "Mi negocio";
  const verificados = filas.filter(
    (cobro) => cobro.estado === "pagado_verificado" || cobro.estado === "liberado",
  ).length;

  return (
    <div className="mx-auto flex w-full max-w-5xl min-w-0 flex-col gap-7">
      <header className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div className="min-w-0">
          <h1 className="font-display text-3xl font-bold tracking-tight text-ink">
            {nombrePersonalizado ? `Hola, ${nombre}` : "Resumen de hoy"}
          </h1>
          <p className="mt-1 text-sm text-muted">Cobros verificados de tu operación.</p>
        </div>
        <Link
          href="/panel/nuevo"
          className="payvro-btn inline-flex min-h-11 items-center justify-center gap-2 rounded-lg bg-petroleo px-4 text-sm font-semibold text-white hover:bg-ink"
        >
          + Nuevo cobro
        </Link>
      </header>

      <section aria-label="Resumen del día" className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <TarjetaResumen titulo="Cobrado hoy" valor={<Monto centavos={resumen.verificadoHoyCentavos} />} />
        <TarjetaResumen titulo="Por liberar" valor={resumen.porLiberar} />
        <TarjetaResumen titulo="Total cobros / Verificados" valor={`${filas.length} / ${verificados}`} />
        <TarjetaResumen
          titulo="En revisión"
          valor={resumen.enRevision}
          destacado={resumen.enRevision > 0}
          pie={
            resumen.enRevision > 0 ? (
              <Link href="/panel/cobros?estado=en_revision" className="font-semibold text-[#7A3500] underline dark:text-amber-200">
                Revisar en cuarentena
              </Link>
            ) : undefined
          }
        />
      </section>

      <GraficaIngresos serie={serieIngresos(filas)} rotulo={rotulo} />

      <section id="cobros" className="flex min-w-0 flex-col gap-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="font-display text-xl font-semibold text-ink">Últimos cobros</h2>
          <Link
            href="/panel/cobros"
            className="inline-flex min-h-10 items-center gap-1.5 text-sm font-semibold text-petroleo hover:text-ink hover:underline"
          >
            Ver todos los cobros
            <span aria-hidden="true">→</span>
          </Link>
        </div>
        <TablaCobros cobros={recientes} />
      </section>
    </div>
  );
}


