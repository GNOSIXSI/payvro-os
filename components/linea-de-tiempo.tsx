import { formatoFechaHora } from "@/lib/tiempo";
import { textoDeEvento } from "@/lib/motivos";
import { cn } from "@/lib/utils";

const HITOS = [
  { tipo: "cobro.creado", etiqueta: "Cobro creado", descripcion: "QR CoDi emitido y listo para escanear" },
  { tipo: "pago.verificado", etiqueta: "Pago verificado", descripcion: "Confirmado directo contra el banco" },
  { tipo: "cobro.liberado", etiqueta: "Liberado", descripcion: "Pedido autorizado una sola vez" },
] as const;

export type EntradaBitacora = {
  tipo: string;
  en: number;
};

function horaDe(entradas: readonly EntradaBitacora[], tipo: string): number | null {
  const entrada = entradas.find((item) => item.tipo === tipo);
  return entrada ? entrada.en : null;
}

export function LineaDeTiempo({ entradas }: { entradas: readonly EntradaBitacora[] }) {
  const completados = HITOS.map((h) => horaDe(entradas, h.tipo) !== null);
  const indiceActual = completados.findIndex((ok) => !ok);

  return (
    <ol className="space-y-0">
      {HITOS.map((hito, idx) => {
        const en = horaDe(entradas, hito.tipo);
        const hecho = en !== null;
        const enCurso = !hecho && idx === indiceActual;
        const esUltimoHito = idx === HITOS.length - 1;

        return (
          <li key={hito.tipo} className="relative flex gap-3.5 pb-5 last:pb-0">
            {!esUltimoHito ? (
              <span
                aria-hidden="true"
                className={cn(
                  "absolute top-7 bottom-0 left-[13px] w-0.5 rounded-full transition-colors duration-300",
                  hecho ? "bg-codi" : "bg-line",
                )}
              />
            ) : null}

            <span
              aria-hidden="true"
              className={cn(
                "relative z-10 mt-0.5 flex size-7 shrink-0 items-center justify-center rounded-full border-2 transition-all duration-300",
                hecho
                  ? "border-codi bg-codi text-white shadow-[0_6px_18px_-6px_rgba(38,166,91,0.75)]"
                  : enCurso
                    ? "border-petroleo bg-petroleo/12 text-petroleo"
                    : "border-line bg-tarjeta text-muted",
              )}
            >
              {hecho ? (
                <svg viewBox="0 0 20 20" className="size-4" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M5 10.5l3.2 3.2L15 7" />
                </svg>
              ) : enCurso ? (
                <span className="size-2.5 rounded-full bg-petroleo payvro-isotipo-pulso" />
              ) : (
                <span className="size-2 rounded-full bg-line" />
              )}
            </span>

            <div className="min-w-0 flex-1 pt-0.5">
              <span className="sr-only">
                {hecho ? "Completado: " : enCurso ? "En progreso: " : "Pendiente: "}
              </span>
              <div className="flex flex-wrap items-center gap-2">
                <span className={cn("font-display text-sm font-semibold", hecho || enCurso ? "text-ink" : "text-muted")}>
                  {hito.etiqueta}
                </span>
                {enCurso ? (
                  <span className="inline-flex items-center rounded-full border border-petroleo/35 bg-petroleo/12 px-2 py-0.5 text-[11px] font-semibold text-petroleo dark:border-[#00B8B2]/45 dark:bg-[#00B8B2]/15 dark:text-[#7BF4EF]">
                    En progreso
                  </span>
                ) : null}
              </div>
              <p className="mt-0.5 text-xs text-muted">{hito.descripcion}</p>
              <span className={cn("mt-1 block text-xs", hecho ? "font-medium text-codi" : "text-muted")}>
                {en === null ? "Pendiente" : formatoFechaHora(en)}
              </span>
            </div>
          </li>
        );
      })}
      {entradas.map((entrada, index) => {
        const texto = textoDeEvento(entrada.tipo);
        if (!texto) return null;
        return (
          <li key={`${entrada.tipo}-${index}`} className="relative flex gap-3.5 pt-3">
            <span
              aria-hidden="true"
              className="relative z-10 mt-0.5 flex size-7 shrink-0 items-center justify-center rounded-full border-2 border-amber-500/60 bg-amber-500/12 text-amber-600 dark:text-amber-400"
            >
              <span className="size-2 rounded-full bg-amber-500" />
            </span>
            <div className="min-w-0 flex-1 pt-0.5">
              <span className="font-display text-sm font-semibold text-ink">{texto}</span>
              <span className="mt-0.5 block text-xs text-muted">{formatoFechaHora(entrada.en)}</span>
            </div>
          </li>
        );
      })}
    </ol>
  );
}
