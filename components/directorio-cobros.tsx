"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { CargaSeccion } from "@/components/carga-payvro";
import { ConfiguraConvex } from "@/components/configura-convex";
import { TablaCobros, type CobroLista } from "@/components/tabla-cobros";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { SuscripcionesCobros, useSerieCobros } from "@/components/use-cobros-panel";
import { estadoParaDueno } from "@/lib/estados";
import { exportarCortePdf } from "@/lib/exportar-payvro";
import { HAY_CONVEX } from "@/lib/hay-convex";
import { cn } from "@/lib/utils";

type FiltroCobros = "todos" | "esperando" | "liberado" | "en_revision" | "cerrados";

const FILTROS: ReadonlyArray<{ clave: FiltroCobros; etiqueta: string }> = [
  { clave: "todos", etiqueta: "Todos" },
  { clave: "esperando", etiqueta: "Esperando pago" },
  { clave: "liberado", etiqueta: "Liberado" },
  { clave: "en_revision", etiqueta: "En revisión" },
  { clave: "cerrados", etiqueta: "Expirado / Cancelado" },
];

function normalizarFiltro(valor: string | undefined): FiltroCobros {
  if (valor === "esperando" || valor === "esperando_pago") return "esperando";
  if (valor === "liberado") return "liberado";
  if (valor === "en_revision") return "en_revision";
  if (valor === "cerrados" || valor === "expirado" || valor === "cancelado") return "cerrados";
  return "todos";
}

function coincideFiltro(cobro: CobroLista, filtro: FiltroCobros): boolean {
  if (filtro === "todos") return true;
  if (filtro === "esperando") return cobro.estado === "esperando_pago" || cobro.estado === "borrador";
  if (filtro === "liberado") return cobro.estado === "liberado" || cobro.estado === "pagado_verificado";
  if (filtro === "en_revision") return cobro.estado === "en_revision";
  return cobro.estado === "expirado" || cobro.estado === "cancelado";
}

function coincideBusqueda(cobro: CobroLista, consulta: string): boolean {
  const limpia = consulta.trim().toLowerCase();
  if (!limpia) return true;
  const sinHash = limpia.startsWith("#") ? limpia.slice(1) : limpia;
  if (String(cobro.folio).includes(sinHash)) return true;
  return cobro.concepto.toLowerCase().includes(limpia);
}

export function DirectorioCobros({ filtroInicial }: { filtroInicial?: string }) {
  const serie = useSerieCobros();
  const [filtro, setFiltro] = useState<FiltroCobros>(() => normalizarFiltro(filtroInicial));
  const [busqueda, setBusqueda] = useState("");

  const filas = serie.estado.filas;

  const conteos = useMemo(() => {
    const mapa: Record<FiltroCobros, number> = {
      todos: filas.length,
      esperando: 0,
      liberado: 0,
      en_revision: 0,
      cerrados: 0,
    };
    for (const cobro of filas) {
      if (coincideFiltro(cobro, "esperando")) mapa.esperando += 1;
      else if (coincideFiltro(cobro, "liberado")) mapa.liberado += 1;
      else if (coincideFiltro(cobro, "en_revision")) mapa.en_revision += 1;
      else mapa.cerrados += 1;
    }
    return mapa;
  }, [filas]);

  const filtrados = useMemo(
    () => filas.filter((cobro) => coincideFiltro(cobro, filtro) && coincideBusqueda(cobro, busqueda)),
    [filas, filtro, busqueda],
  );

  if (!HAY_CONVEX) {
    return <ConfiguraConvex />;
  }

  return (
    <>
      <SuscripcionesCobros cursores={serie.cursores} onPagina={serie.reportar} />
      {!serie.estado.completo ? (
        <CargaSeccion mensaje="Cargando cobros…" />
      ) : (
        <div className="mx-auto flex w-full max-w-5xl min-w-0 flex-col gap-5 sm:gap-6">
          <header className="flex flex-wrap items-end justify-between gap-4">
            <div className="min-w-0">
              <h1 className="font-display text-3xl font-bold tracking-tight text-ink">Cobros</h1>
              <p className="mt-1 text-sm text-muted">
                {filas.length === 0
                  ? "Aquí aparecerá el historial completo de tus cobros CoDi."
                  : `${filas.length} ${filas.length === 1 ? "cobro registrado" : "cobros registrados"} en tu panel.`}
              </p>
            </div>
            <div className="flex w-full flex-wrap items-center gap-2 sm:w-auto">
              {filtrados.length > 0 ? (
                <Button
                  type="button"
                  variant="outline"
                  className="min-h-11 w-full gap-2 sm:w-auto"
                  onClick={() => {
                    const etiquetaFiltro = FILTROS.find((f) => f.clave === filtro)?.etiqueta ?? "Todos";
                    exportarCortePdf(
                      filtrados.map((c) => ({
                        folio: c.folio,
                        concepto: c.concepto,
                        montoCentavos: c.montoCentavos,
                        estadoEtiqueta: estadoParaDueno(c.estado).etiqueta,
                        creadoEn: c.creadoEn,
                      })),
                      etiquetaFiltro,
                    );
                  }}
                >
                  Exportar PDF
                </Button>
              ) : null}
              <Link
                href="/panel/nuevo"
                className="payvro-btn inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-lg bg-petroleo px-4 text-sm font-semibold text-white hover:bg-ink sm:w-auto"
              >
                <svg aria-hidden="true" viewBox="0 0 24 24" className="size-4" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round">
                  <path d="M12 5v14M5 12h14" />
                </svg>
                Nuevo cobro
              </Link>
            </div>
          </header>

          <section aria-label="Filtros de cobros" className="flex min-w-0 flex-col gap-3 rounded-2xl border border-line bg-white p-4">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div className="relative w-full sm:max-w-sm">
                <label htmlFor="buscar-cobros" className="sr-only">
                  Buscar por concepto o folio
                </label>
                <Input
                  id="buscar-cobros"
                  type="search"
                  value={busqueda}
                  onChange={(e) => setBusqueda(e.target.value)}
                  placeholder="Buscar por concepto o folio (#1)…"
                  className="min-h-11 min-w-0 bg-paper/45 pr-9 text-sm"
                />
              </div>

              <p className="text-xs font-medium text-muted tabular-nums">
                Mostrando {filtrados.length} de {filas.length}
              </p>
            </div>

            <div className="flex min-w-0 flex-wrap gap-2" role="group" aria-label="Filtrar por estado">
              {FILTROS.map((opcion) => {
                const activo = filtro === opcion.clave;
                return (
                  <button
                    key={opcion.clave}
                    type="button"
                    aria-pressed={activo}
                    onClick={() => setFiltro(opcion.clave)}
                    className={cn(
                      "payvro-btn inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-full border px-3 text-xs font-semibold",
                      activo
                        ? "border-petroleo bg-petroleo text-white"
                        : "border-line bg-paper/60 text-ink hover:border-petroleo hover:bg-paper",
                    )}
                  >
                    <span>{opcion.etiqueta}</span>
                    <span
                      className={cn(
                        "rounded-full px-1.5 py-0.5 text-[11px] tabular-nums",
                        activo ? "bg-white/20 text-white" : "bg-white text-muted",
                      )}
                    >
                      {conteos[opcion.clave]}
                    </span>
                  </button>
                );
              })}
            </div>
          </section>

          {filas.length > 0 && filtrados.length === 0 ? (
            <div className="flex flex-col items-start gap-3 rounded-xl border border-line bg-white p-6">
              <p className="text-sm font-medium text-ink">Ningún cobro coincide con tu búsqueda o filtro actual.</p>
              <button
                type="button"
                onClick={() => {
                  setFiltro("todos");
                  setBusqueda("");
                }}
                className="payvro-btn inline-flex min-h-11 cursor-pointer items-center rounded-md border border-line bg-paper px-3.5 text-sm font-semibold text-ink hover:border-petroleo"
              >
                Limpiar filtros
              </button>
            </div>
          ) : (
            <TablaCobros cobros={filtrados} mostrarAccionCopiar />
          )}
        </div>
      )}
    </>
  );
}
