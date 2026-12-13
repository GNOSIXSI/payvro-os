"use client";

import dynamic from "next/dynamic";
import { useId } from "react";
import { formatoMXN } from "@/lib/formato";
import type { DiaSerie, RotuloIngresos } from "@/lib/serie";

const Barras = dynamic(() => import("@/components/barras-ingresos").then((mod) => mod.BarrasIngresos), {
  ssr: false,
});

export function GraficaIngresos({ serie, rotulo }: { serie: readonly DiaSerie[]; rotulo: RotuloIngresos }) {
  const descripcion = useId();
  const total = serie.reduce((suma, dia) => suma + dia.centavos, 0);
  const detalle = serie.map((dia) => `${dia.etiqueta}: ${formatoMXN(dia.centavos)}`).join("; ");
  return (
    <section aria-label={rotulo.titulo} aria-describedby={descripcion} className="flex min-w-0 flex-col gap-4">
      <span hidden id={descripcion}>Total: {formatoMXN(total)}. {detalle}</span>
      <h2 className="font-display text-xl font-semibold text-ink">{rotulo.titulo}</h2>
      {rotulo.aviso ? <p className="text-sm font-medium text-ink">{rotulo.aviso}</p> : null}
      {total === 0 ? (
        <p className="text-muted">Los cobros liberados aparecerán aquí cuando cobres el primero.</p>
      ) : (
        <Barras serie={serie} />
      )}
    </section>
  );
}
