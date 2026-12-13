import type { EstadoCobro } from "@/lib/estados";
import { cn } from "@/lib/utils";

type Audiencia = "dueno" | "pagador";
type Paso = { etiqueta: string; descripcion: string };

const PASOS_DUENO: readonly Paso[] = [
  { etiqueta: "Cobro creado", descripcion: "El cobro quedó registrado." },
  { etiqueta: "Esperando pago CoDi", descripcion: "El banco aún no confirma el pago." },
  { etiqueta: "Pago verificado", descripcion: "La evidencia se confirmó directamente con pey." },
  { etiqueta: "Liberado ✓", descripcion: "El pedido quedó autorizado una sola vez." },
];

const PASOS_PAGADOR: readonly Paso[] = [
  { etiqueta: "QR listo", descripcion: "Escanea el QR desde la app de tu banco." },
  { etiqueta: "Verificando en banco", descripcion: "Estamos comprobando el pago con el banco." },
  { etiqueta: "Confirmado", descripcion: "El negocio recibió la confirmación del pago." },
];

export function ProgresoEstadoCobro({
  estado,
  audiencia,
  compacto = false,
}: {
  estado: EstadoCobro;
  audiencia: Audiencia;
  compacto?: boolean;
}) {
  const nombre = audiencia === "dueno" ? "Progreso del cobro" : "Progreso del pago";
  const pasos = audiencia === "dueno" ? PASOS_DUENO : PASOS_PAGADOR;

  if (estado === "cancelado" || estado === "expirado") {
    return (
      <section
        role="region"
        aria-label={nombre}
        className={cn(
          "rounded-2xl border border-line bg-tarjeta text-muted",
          compacto ? "mx-auto w-full max-w-lg px-4 py-3" : "px-4 py-4 sm:px-5",
        )}
      >
        <div className="flex min-w-0 items-start gap-3">
          <IconoCerrado />
          <div className="min-w-0">
            <h2 className="font-display font-semibold text-ink">
              {audiencia === "dueno" ? (estado === "cancelado" ? "Cancelado" : "Expirado") : "Cobro cerrado"}
            </h2>
            <p className="mt-1 text-sm leading-relaxed">
              Este cobro ya no está disponible y no acepta operaciones nuevas.
            </p>
          </div>
        </div>
      </section>
    );
  }

  const indiceActual = indiceDeEstado(estado, audiencia);
  const revision = estado === "en_revision";

  return (
    <section
      role="region"
      aria-label={nombre}
      className={cn(
        "min-w-0 rounded-2xl border bg-tarjeta",
        compacto ? "mx-auto w-full max-w-lg px-4 py-4" : "px-4 py-5 sm:px-5",
        revision
          ? "border-amber-400/70 bg-amber-50/70 dark:border-amber-700/70 dark:bg-amber-950/25"
          : "border-line",
      )}
    >
      <div className="mb-3 flex min-w-0 items-center gap-2">
        {revision ? <IconoRevision /> : <span className="size-2 shrink-0 rounded-full bg-petroleo" aria-hidden="true" />}
        <h2 className="font-display text-sm font-semibold text-ink">
          {revision ? "En revisión" : audiencia === "dueno" ? "Seguimiento del cobro" : "Seguimiento del pago"}
        </h2>
      </div>

      {revision ? (
        <p className="mb-3 rounded-lg border border-amber-500/35 bg-amber-100/70 px-3 py-2 text-sm font-medium leading-relaxed text-amber-950 dark:border-amber-700/60 dark:bg-amber-950/50 dark:text-amber-100">
          El pago se detuvo para revisión. No se liberó automáticamente.
        </p>
      ) : null}

      <ol aria-label="Pasos del cobro" className="space-y-2">
        {pasos.map((paso, indice) => {
          const completado = revision ? indice < 2 : indice < indiceActual;
          const actual = !revision && indice === indiceActual;
          const finalizado = completado && indice === pasos.length - 1;
          const descripcion = revision && indice === 2
            ? "El pago requiere revisión antes de confirmarse."
            : revision && indice === 3
              ? "La liberación está detenida; no se autorizó el pedido."
              : actual && estado === "esperando_pago" && indice === 1
                ? audiencia === "dueno"
                  ? "Esperando confirmación bancaria en tiempo real."
                  : "Verificando el pago directamente con el banco."
                : paso.descripcion;

          return (
            <li
              key={paso.etiqueta}
              aria-current={actual ? "step" : undefined}
              className="relative flex min-w-0 items-start gap-3"
            >
              {indice < pasos.length - 1 && (
                <span aria-hidden="true" className="absolute top-7 -bottom-3 left-3.5 w-px bg-line">
                  <span className={cn("block h-full origin-top bg-petroleo motion-safe:transition-transform motion-safe:duration-200 motion-safe:ease-out", completado ? "scale-y-100" : "scale-y-0")} />
                </span>
              )}
              <span
                aria-hidden="true"
                className={cn(
                  "relative mt-0.5 flex size-7 shrink-0 items-center justify-center rounded-full border text-xs font-bold motion-safe:transition-colors motion-safe:duration-200 motion-safe:ease-out",
                  completado
                    ? finalizado
                      ? "border-emerald-700 bg-emerald-700 text-white ring-4 ring-emerald-500/15"
                      : "border-petroleo bg-petroleo text-white"
                    : actual
                      ? "border-petroleo bg-petroleo/10 text-petroleo dark:border-[#00B8B2] dark:bg-[#00B8B2]/15 dark:text-[#7BF4EF]"
                      : "border-line bg-tarjeta text-muted",
                )}
              >
                {completado ? <IconoListo /> : actual && estado === "esperando_pago" && indice === 1 ? (
                  <span className="relative size-2.5 rounded-full bg-current">
                    <span className="absolute inset-0 rounded-full bg-current motion-safe:animate-ping" />
                  </span>
                ) : (
                  indice + 1
                )}
              </span>
              <div className="min-w-0 flex-1 pb-1">
                <p
                  className={cn(
                    "break-words text-sm font-semibold motion-safe:transition-colors motion-safe:duration-200 motion-safe:ease-out",
                    finalizado ? "text-emerald-800 dark:text-emerald-300" : completado || actual ? "text-ink" : "text-muted",
                    actual && estado === "esperando_pago" ? "text-petroleo dark:text-[#7BF4EF]" : "",
                  )}
                >
                  {indice + 1}. {paso.etiqueta}
                  {completado ? <span className="sr-only"> — completado</span> : null}
                  {actual ? <span className="sr-only"> — en progreso</span> : null}
                  {revision && indice === 2 ? <span className="sr-only"> — detenido para revisión</span> : null}
                </p>
                {!compacto || actual || revision ? (
                  <p className="mt-0.5 break-words text-xs leading-relaxed text-muted">{descripcion}</p>
                ) : null}
              </div>
            </li>
          );
        })}
      </ol>
    </section>
  );
}

function indiceDeEstado(estado: EstadoCobro, audiencia: Audiencia): number {
  if (audiencia === "pagador") {
    if (estado === "esperando_pago") return 1;
    if (estado === "pagado_verificado" || estado === "liberado") return 3;
    return 0;
  }
  if (estado === "borrador") return 0;
  if (estado === "esperando_pago") return 1;
  if (estado === "pagado_verificado") return 2;
  if (estado === "liberado") return 4;
  return 0;
}

function IconoListo() {
  return (
    <svg viewBox="0 0 20 20" className="size-4" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
      <path d="m4.5 10.5 3.2 3.2 7.8-7.8" />
    </svg>
  );
}

function IconoRevision() {
  return (
    <svg aria-hidden="true" viewBox="0 0 24 24" className="size-5 shrink-0 text-amber-700 dark:text-amber-300" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
      <path d="M12 3.5 2.8 20h18.4L12 3.5Z" />
      <path d="M12 9v4.5m0 3h.01" />
    </svg>
  );
}

function IconoCerrado() {
  return (
    <svg aria-hidden="true" viewBox="0 0 24 24" className="mt-0.5 size-5 shrink-0" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
      <circle cx="12" cy="12" r="9" />
      <path d="m9 9 6 6m0-6-6 6" />
    </svg>
  );
}
