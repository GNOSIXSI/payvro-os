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
          "inline-flex items-center gap-2 rounded-full px-3 py-1 text-sm font-medium",
          "motion-safe:transition-colors motion-safe:duration-200 motion-safe:ease-out",
          CLASE[chip],
        )}
      >
        <span className="size-2 shrink-0 rounded-full bg-current" aria-hidden="true" />
        {etiqueta}
      </span>
    </>
  );
}
