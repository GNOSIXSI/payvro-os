import type { VistaEstado } from "@/lib/estados";
import { cn } from "@/lib/utils";

const CLASE: Record<VistaEstado["chip"], string> = {
  amber: "chip-estado-amber",
  teal: "chip-estado-verificado",
  petroleo: "chip-estado-liberado",
  orange: "chip-estado-revision",
  neutral: "chip-estado-neutral",
};

const ESTILOS = `
.chip-estado-verificado { background: #26A65B; color: #FFFFFF; }
.chip-estado-liberado { background: #16A34A; color: #FFFFFF; }
.chip-estado-amber { background: #FFF2C2; color: #5A4300; }
.chip-estado-revision { background: #FFE4CC; color: #7A3500; }
.chip-estado-neutral { background: #E7E5E4; color: #44403C; }
html.dark .chip-estado-verificado { background: #26A65B; color: #FFFFFF; }
html.dark .chip-estado-liberado { background: #16A34A; color: #FFFFFF; }
html.dark .chip-estado-amber { background: #5C4810; color: #FFE7A3; }
html.dark .chip-estado-revision { background: #6B3010; color: #FFD0B0; }
html.dark .chip-estado-neutral { background: #334155; color: #E2E8F0; }
`;

export function ChipEstado({ etiqueta, chip }: VistaEstado) {
  return (
    <>
      <style>{ESTILOS}</style>
      <span
        className={cn(
          "inline-flex min-h-8 items-center gap-2 rounded-full px-3 py-1 text-sm font-medium",
          "motion-safe:transition-colors motion-safe:duration-200 motion-safe:ease-out",
          CLASE[chip],
        )}
      >
        <IconoEstado chip={chip} />
        {etiqueta}
      </span>
    </>
  );
}

function IconoEstado({ chip }: { chip: VistaEstado["chip"] }) {
  const animar = chip === "amber" ? "motion-safe:animate-pulse" : "";
  if (chip === "amber") {
    return (
      <svg aria-hidden="true" viewBox="0 0 20 20" className={cn("size-4 shrink-0", animar)} fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
        <circle cx="10" cy="10" r="7.2" />
        <path d="M10 5.8v4.5l2.8 1.7" />
      </svg>
    );
  }
  if (chip === "orange") {
    return (
      <svg aria-hidden="true" viewBox="0 0 20 20" className="size-4 shrink-0" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
        <path d="M10 2.5 1.8 17h16.4L10 2.5Z" />
        <path d="M10 7v4m0 2.5h.01" />
      </svg>
    );
  }
  if (chip === "neutral") {
    return (
      <svg aria-hidden="true" viewBox="0 0 20 20" className="size-4 shrink-0" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
        <circle cx="10" cy="10" r="7.2" />
        <path d="M10 6.5v4.2m0 2.8h.01" />
      </svg>
    );
  }
  return (
    <svg aria-hidden="true" viewBox="0 0 20 20" className="size-4 shrink-0" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
      <circle cx="10" cy="10" r="7.2" />
      <path d="m6.3 10.2 2.4 2.4 5-5.2" />
    </svg>
  );
}
