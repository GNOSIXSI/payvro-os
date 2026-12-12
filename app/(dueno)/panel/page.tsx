"use client";

import Image from "next/image";
import Link from "next/link";
import { useQuery } from "convex/react";
import { CargaSeccion } from "@/components/carga-payvro";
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
      {resumenRemoto === undefined || !serie.estado.completo ? (
        <CargaSeccion mensaje="Cargando cobros…" />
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
  const mostrarGuiaInicio = !nombrePersonalizado || filas.length === 0;

  return (
    <div className="mx-auto flex w-full max-w-5xl min-w-0 flex-col gap-7">
      <header className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div className="min-w-0">
          <h1 className="font-display text-3xl font-bold tracking-tight text-ink">Inicio</h1>
          <p className="mt-1 text-sm text-muted">
            {nombrePersonalizado ? `Hola, ${nombre}. Resumen operativo en tiempo real.` : "Resumen operativo de tus cobros CoDi."}
          </p>
        </div>

        {negocio ? <EstadoMotorStrip negocio={negocio} /> : null}
      </header>

      {mostrarGuiaInicio && negocio ? (
        <GuiaPrimerosPasos
          nombrePersonalizado={nombrePersonalizado}
          cuentaLista={negocio.cuentaLista}
          tieneCobros={filas.length > 0}
        />
      ) : null}

      <section aria-label="Resumen del día" className="grid gap-3 sm:grid-cols-3">
        <TarjetaResumen titulo="Cobrado hoy" valor={<Monto centavos={resumen.verificadoHoyCentavos} />} />
        <TarjetaResumen titulo="Por liberar" valor={resumen.porLiberar} />
        <TarjetaResumen
          titulo="En revisión"
          valor={resumen.enRevision}
          destacado={resumen.enRevision > 0}
          pie={
            resumen.enRevision > 0 ? (
              <Link href="/panel/cobros?estado=en_revision" className="font-semibold text-[#7A3500] underline">
                Revisar en cuarentena
              </Link>
            ) : undefined
          }
        />
      </section>

      <AtajoAgente />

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

function EstadoMotorStrip({ negocio }: { negocio: NegocioPanel }) {
  return (
    <div className="flex flex-wrap items-center gap-2 text-xs font-medium">
      <span
        className={
          negocio.cuentaLista
            ? "inline-flex items-center gap-1.5 rounded-full border border-[#B9E4E1] bg-[#E8F8F7] px-3 py-1 text-[#04575F]"
            : "inline-flex items-center gap-1.5 rounded-full border border-[#E9D196] bg-[#FFF8E1] px-3 py-1 text-[#5A4300]"
        }
      >
        <span aria-hidden="true" className="size-1.5 rounded-full bg-current" />
        Cuenta en pey: {negocio.cuentaLista ? "lista" : "en validación"}
      </span>
      <span
        className={
          negocio.cobrosPausados
            ? "inline-flex items-center gap-1.5 rounded-full border border-[#E39652] bg-[#FFF4EB] px-3 py-1 text-[#7A3500]"
            : "inline-flex items-center gap-1.5 rounded-full border border-line bg-white px-3 py-1 text-ink"
        }
      >
        <span aria-hidden="true" className="size-1.5 rounded-full bg-current" />
        {negocio.cobrosPausados ? "Cobros pausados" : "Cobros activos"}
      </span>
    </div>
  );
}

function GuiaPrimerosPasos({
  nombrePersonalizado,
  cuentaLista,
  tieneCobros,
}: {
  nombrePersonalizado: boolean;
  cuentaLista: boolean;
  tieneCobros: boolean;
}) {
  const pasos = [
    {
      num: "1",
      titulo: "Personaliza tu negocio",
      detalle: nombrePersonalizado ? "Listo en tu perfil" : "Define nombre, giro y color de marca",
      href: "/panel/ajustes",
      listo: nombrePersonalizado,
    },
    {
      num: "2",
      titulo: "Verifica cuenta pey",
      detalle: cuentaLista ? "Cuenta lista para cobrar" : "Revisa el estado en Ajustes",
      href: "/panel/ajustes",
      listo: cuentaLista,
    },
    {
      num: "3",
      titulo: "Crea tu primer cobro CoDi",
      detalle: tieneCobros ? "Primer cobro registrado" : "Genera un QR con monto fijo",
      href: "/panel/nuevo",
      listo: tieneCobros,
    },
  ] as const;

  return (
    <section aria-label="Primeros pasos" className="rounded-2xl border border-line bg-white p-5">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <h2 className="font-display text-base font-semibold text-ink">Pon tu operación a punto</h2>
        <Link href="/panel/asistente" className="text-xs font-semibold text-petroleo hover:underline">
          Consultar al Agente →
        </Link>
      </div>
      <ol className="grid gap-3 sm:grid-cols-3">
        {pasos.map((paso) => (
          <li key={paso.num}>
            <Link
              href={paso.href}
              className="payvro-btn flex h-full items-start gap-3 rounded-xl border border-line bg-paper/55 p-3.5 hover:border-petroleo hover:bg-paper"
            >
              <span
                aria-hidden="true"
                className={
                  paso.listo
                    ? "inline-flex size-6 shrink-0 items-center justify-center rounded-full bg-petroleo text-xs font-bold text-white"
                    : "inline-flex size-6 shrink-0 items-center justify-center rounded-full border border-line bg-white text-xs font-bold text-ink"
                }
              >
                {paso.listo ? "✓" : paso.num}
              </span>
              <span className="min-w-0">
                <span className="block text-sm font-semibold text-ink">{paso.titulo}</span>
                <span className="mt-0.5 block text-xs text-muted">{paso.detalle}</span>
              </span>
            </Link>
          </li>
        ))}
      </ol>
    </section>
  );
}

function AtajoAgente() {
  return (
    <section
      aria-label="Acceso rápido al Agente"
      className="flex flex-col gap-3 rounded-2xl border border-line bg-white p-4 sm:flex-row sm:items-center sm:justify-between"
    >
      <div className="flex min-w-0 items-center gap-3">
        <Image
          src="/brand/payvro-isotipo-color.svg"
          alt=""
          aria-hidden="true"
          width={32}
          height={32}
          className="size-8 shrink-0"
        />
        <div className="min-w-0">
          <p className="text-sm font-semibold text-ink">Preguntar al Agente PAYVRO</p>
          <p className="text-xs text-muted">
            Consulta cobros reales, pagos en cuarentena, estado de pey o prepara un borrador en segundos.
          </p>
        </div>
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <Link
          href="/panel/asistente?q=Resumen%20de%20hoy"
          className="payvro-btn inline-flex min-h-10 items-center justify-center rounded-lg border border-line bg-paper px-3 text-xs font-semibold text-ink hover:border-petroleo hover:text-petroleo"
        >
          Resumen de hoy
        </Link>
        <Link
          href="/panel/asistente"
          className="payvro-btn inline-flex min-h-10 items-center justify-center rounded-lg bg-ink px-4 text-xs font-semibold text-white hover:bg-petroleo"
        >
          Abrir Agente
        </Link>
      </div>
    </section>
  );
}
