import type { ReactNode } from "react";

type RegionProps = {
  mensaje: string;
  className?: string;
  children: ReactNode;
};

function RegionEsqueleto({ mensaje, className = "", children }: RegionProps) {
  return (
    <section role="status" aria-live="polite" aria-busy="true" className={`min-w-0 overflow-x-clip motion-safe:animate-[esqueleto-entrada_180ms_ease-out_both] ${className}`}>
      <span className="sr-only">{mensaje}</span>
      {children}
    </section>
  );
}

function Bloque({ className = "" }: { className: string }) {
  return (
    <div
      aria-hidden="true"
      className={`motion-safe:animate-pulse rounded-lg border border-line bg-ink/[0.07] dark:bg-white/[0.08] ${className}`}
    />
  );
}

function FilasTabla({ cantidad, columnas = 4 }: { cantidad: number; columnas?: number }) {
  const columnasResponsive = columnas === 5 ? "sm:grid-cols-5" : "sm:grid-cols-4";

  return (
    <div data-skeleton-table="true" className="overflow-hidden rounded-xl border border-line bg-white">
      <div className={`hidden ${columnasResponsive} gap-4 border-b border-line px-4 py-3 sm:grid`}>
        {Array.from({ length: columnas }, (_, indice) => (
          <Bloque key={indice} className="h-3 w-3/4" />
        ))}
      </div>
      {Array.from({ length: cantidad }, (_, indice) => (
        <div
          key={indice}
          data-skeleton-row="true"
          className={`grid grid-cols-2 gap-4 border-b border-line px-4 py-4 last:border-b-0 ${columnasResponsive}`}
        >
          {Array.from({ length: columnas }, (_, columna) => (
            <Bloque key={columna} className={`${columna > 1 ? "hidden sm:block" : "block"} h-4 w-full max-w-36`} />
          ))}
        </div>
      ))}
    </div>
  );
}

export function EsqueletoEntrar() {
  return (
    <RegionEsqueleto mensaje="Cargando formulario de acceso…" className="flex w-full justify-center">
      <div className="w-full max-w-md rounded-2xl border border-line bg-white p-6 shadow-[0_24px_60px_-28px_rgba(12,20,26,0.22)] sm:p-8">
        <Bloque className="mx-auto h-7 w-2/3" />
        <Bloque className="mx-auto mt-3 h-4 w-1/2 border-0 bg-ink/[0.05] dark:bg-white/[0.06]" />
        <div className="mt-8 space-y-4">
          <Bloque className="h-3 w-24 border-0 bg-ink/[0.05] dark:bg-white/[0.06]" />
          <Bloque className="h-11 w-full rounded-lg" />
          <Bloque className="h-11 w-full rounded-lg bg-petroleo/20 dark:bg-petroleo/30" />
        </div>
      </div>
    </RegionEsqueleto>
  );
}

export function EsqueletoInicio() {
  return (
    <RegionEsqueleto mensaje="Cargando resumen del panel…" className="mx-auto flex w-full max-w-5xl min-w-0 flex-col gap-7">
      <header className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div className="flex-1 space-y-3">
          <Bloque className="h-9 w-56 max-w-full border-0 bg-ink/[0.05] dark:bg-white/[0.06]" />
          <Bloque className="h-4 w-64 max-w-full border-0 bg-ink/[0.05] dark:bg-white/[0.06]" />
        </div>
        <Bloque className="h-11 w-full rounded-lg sm:w-36" />
      </header>
      <section aria-label="Indicadores del día" className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {Array.from({ length: 4 }, (_, indice) => (
          <div key={indice} className="min-h-28 rounded-xl border border-line bg-white p-4">
            <Bloque className="h-3 w-24 border-0 bg-ink/[0.05] dark:bg-white/[0.06]" />
            <Bloque className="mt-5 h-7 w-28 max-w-full border-0 bg-ink/[0.09] dark:bg-white/[0.12]" />
          </div>
        ))}
      </section>
      <Bloque className="h-72 w-full rounded-2xl bg-white p-4 sm:h-80" />
      <section className="flex flex-col gap-4">
        <div className="flex items-center justify-between gap-3">
          <h2 className="sr-only">Últimos cobros</h2>
          <Bloque className="h-6 w-40 border-0 bg-ink/[0.05] dark:bg-white/[0.06]" />
          <Bloque className="h-4 w-28 border-0 bg-ink/[0.05] dark:bg-white/[0.06]" />
        </div>
        <FilasTabla cantidad={5} />
      </section>
    </RegionEsqueleto>
  );
}

export function EsqueletoCobros() {
  return (
    <RegionEsqueleto mensaje="Cargando cobros…" className="mx-auto flex w-full max-w-5xl min-w-0 flex-col gap-5 sm:gap-6">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div className="space-y-3">
          <Bloque className="h-9 w-40 border-0 bg-ink/[0.05] dark:bg-white/[0.06]" />
          <Bloque className="h-4 w-64 max-w-full border-0 bg-ink/[0.05] dark:bg-white/[0.06]" />
        </div>
        <Bloque className="h-11 w-full rounded-lg sm:w-36" />
      </header>
      <section aria-label="Filtros de cobros" className="flex flex-col gap-4 rounded-2xl border border-line bg-white p-4">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <Bloque className="h-11 w-full rounded-lg sm:max-w-sm" />
          <Bloque className="h-4 w-28 border-0 bg-ink/[0.05] dark:bg-white/[0.06]" />
        </div>
        <div className="flex flex-wrap gap-2" aria-hidden="true">
          {Array.from({ length: 5 }, (_, indice) => (
            <Bloque key={indice} className="h-11 w-24 rounded-full" />
          ))}
        </div>
      </section>
      <FilasTabla cantidad={6} columnas={5} />
    </RegionEsqueleto>
  );
}

export function EsqueletoDetalleCobro() {
  return (
    <RegionEsqueleto mensaje="Cargando detalle del cobro…" className="mx-auto flex w-full max-w-5xl min-w-0 flex-col gap-6 sm:gap-8">
      <header className="flex flex-wrap items-start justify-between gap-4 rounded-2xl border border-line bg-white p-4 sm:p-6">
        <div className="min-w-0 flex-1 space-y-3">
          <Bloque className="h-4 w-24 border-0 bg-ink/[0.05] dark:bg-white/[0.06]" />
          <Bloque className="h-8 w-64 max-w-full border-0 bg-ink/[0.07] dark:bg-white/[0.08]" />
          <Bloque className="h-9 w-36 border-0 bg-ink/[0.09] dark:bg-white/[0.12]" />
        </div>
        <Bloque className="h-11 w-full rounded-lg sm:w-36" />
      </header>
      <section aria-label="Seguimiento del cobro" className="rounded-2xl border border-line bg-white p-4 sm:p-6">
        <h2 className="sr-only">Seguimiento del cobro</h2>
        <div className="grid grid-cols-4 gap-2">
          {Array.from({ length: 4 }, (_, indice) => (
            <div key={indice} className="flex flex-col items-center gap-3">
              <Bloque className="size-9 rounded-full" />
              <Bloque className="h-3 w-full max-w-20 border-0 bg-ink/[0.05] dark:bg-white/[0.06]" />
            </div>
          ))}
        </div>
      </section>
      <div className="grid min-w-0 gap-4 sm:gap-6 lg:grid-cols-[minmax(0,360px)_minmax(0,1fr)]">
        <section aria-label="QR CoDi" className="flex min-h-72 flex-col gap-5 rounded-2xl border border-line bg-white p-4 sm:p-6">
          <Bloque className="mx-auto aspect-square w-full max-w-56 rounded-xl" />
          <Bloque className="h-11 w-full rounded-lg" />
        </section>
        <section aria-label="Bitácora" className="flex flex-col gap-5 rounded-2xl border border-line bg-white p-4 sm:p-6">
          <h2 className="sr-only">Bitácora</h2>
          <Bloque className="h-6 w-32 border-0 bg-ink/[0.05] dark:bg-white/[0.06]" />
          {Array.from({ length: 4 }, (_, indice) => (
            <div key={indice} className="flex gap-3 border-b border-line pb-4 last:border-0">
              <Bloque className="size-3 shrink-0 rounded-full" />
              <div className="flex-1 space-y-2">
                <Bloque className="h-4 w-40 max-w-full border-0 bg-ink/[0.07] dark:bg-white/[0.08]" />
                <Bloque className="h-3 w-24 border-0 bg-ink/[0.05] dark:bg-white/[0.06]" />
              </div>
            </div>
          ))}
        </section>
      </div>
    </RegionEsqueleto>
  );
}

export function EsqueletoAjustes() {
  return (
    <RegionEsqueleto mensaje="Cargando ajustes…" className="mx-auto flex w-full max-w-3xl flex-col gap-6">
      <header className="space-y-3">
        <Bloque className="h-9 w-44 border-0 bg-ink/[0.05] dark:bg-white/[0.06]" />
        <Bloque className="h-4 w-72 max-w-full border-0 bg-ink/[0.05] dark:bg-white/[0.06]" />
      </header>
      <section className="space-y-6 rounded-2xl border border-line bg-white p-5 sm:p-7">
        {Array.from({ length: 3 }, (_, indice) => (
          <div key={indice} className="space-y-2">
            <Bloque className="h-4 w-28 border-0 bg-ink/[0.05] dark:bg-white/[0.06]" />
            <Bloque className="h-11 w-full rounded-lg" />
          </div>
        ))}
        <div className="flex items-center justify-between border-t border-line pt-5">
          <Bloque className="h-5 w-36 border-0 bg-ink/[0.05] dark:bg-white/[0.06]" />
          <Bloque className="h-7 w-12 rounded-full" />
        </div>
      </section>
    </RegionEsqueleto>
  );
}

export function EsqueletoAsistente() {
  return (
    <RegionEsqueleto mensaje="Cargando sesiones del Agente…" className="mx-auto flex min-h-[calc(100dvh-8rem)] w-full max-w-2xl flex-col">
      <header className="flex justify-end gap-2 py-1">
        <Bloque className="h-11 w-28 rounded-full" />
        <Bloque className="h-11 w-24 rounded-full" />
      </header>
      <div className="flex flex-1 flex-col items-center justify-center gap-6 py-10">
        <Bloque className="size-12 rounded-full" />
        <Bloque className="h-7 w-80 max-w-full border-0 bg-ink/[0.07] dark:bg-white/[0.08]" />
        <div className="flex max-w-xl flex-wrap justify-center gap-2">
          {Array.from({ length: 4 }, (_, indice) => (
            <Bloque key={indice} className="h-11 w-36 rounded-full" />
          ))}
        </div>
      </div>
      <div className="mt-auto rounded-full border border-line bg-white p-2">
        <Bloque className="h-11 w-full rounded-full" />
      </div>
    </RegionEsqueleto>
  );
}
