"use client";

import Link from "next/link";
import { useState } from "react";
import { ChipEstado } from "@/components/chip-estado";
import { Monto } from "@/components/monto";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { estadoParaDueno, type EstadoCobro } from "@/lib/estados";

export type CobroLista = {
  publicId: string;
  folio: number;
  concepto: string;
  montoCentavos: number;
  estado: EstadoCobro;
  alerta?: "pago_duplicado";
  creadoEn: number;
  verificadoEn?: number;
  liberadoEn?: number;
};

export function TablaCobros({
  cobros,
  mostrarAccionCopiar = false,
}: {
  cobros: readonly CobroLista[];
  mostrarAccionCopiar?: boolean;
}) {
  if (cobros.length === 0) {
    return <EstadoVacio />;
  }

  return (
    <>
      <div className="max-md:hidden">
        <TablaEscritorio cobros={cobros} mostrarAccionCopiar={mostrarAccionCopiar} />
      </div>
      <ul className="flex min-w-0 flex-col gap-3 md:hidden">
        {cobros.map((cobro) => (
          <li key={cobro.publicId}>
            <TarjetaCobro cobro={cobro} mostrarAccionCopiar={mostrarAccionCopiar} />
          </li>
        ))}
      </ul>
    </>
  );
}

function EstadoVacio() {
  return (
    <div className="flex flex-col items-start gap-4 rounded-xl border border-line bg-white p-6">
      <p className="text-ink">Aún no tienes cobros. Crea el primero.</p>
      <Link
        href="/panel/nuevo"
        className="payvro-btn inline-flex min-h-11 items-center justify-center rounded-md bg-petroleo px-4 py-2 text-sm font-semibold text-white hover:bg-ink"
      >
        Nuevo cobro
      </Link>
    </div>
  );
}

function BotonCopiarEnlaceCobro({ publicId, folio }: { publicId: string; folio: number }) {
  const [copiado, setCopiado] = useState(false);

  async function copiar() {
    const url = `${window.location.origin}/pagar/${publicId}`;
    await navigator.clipboard.writeText(url);
    setCopiado(true);
    window.setTimeout(() => setCopiado(false), 1800);
  }

  return (
    <button
      type="button"
      onClick={() => void copiar()}
      aria-label={`Copiar link del cobro #${folio}`}
      className="payvro-btn inline-flex min-h-11 cursor-pointer items-center gap-1.5 rounded-md border border-line bg-white px-2.5 text-xs font-semibold text-ink hover:border-petroleo hover:text-petroleo"
    >
      <svg aria-hidden="true" viewBox="0 0 24 24" className="size-3.5 shrink-0" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <rect x="9" y="9" width="13" height="13" rx="2" />
        <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1" />
      </svg>
      {copiado ? "Copiado" : "Copiar link"}
    </button>
  );
}

function TablaEscritorio({
  cobros,
  mostrarAccionCopiar,
}: {
  cobros: readonly CobroLista[];
  mostrarAccionCopiar: boolean;
}) {
  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead>Cobro</TableHead>
          <TableHead>Concepto</TableHead>
          <TableHead className="text-right">Monto</TableHead>
          <TableHead>Estado</TableHead>
          {mostrarAccionCopiar ? <TableHead className="text-right">Pago</TableHead> : null}
        </TableRow>
      </TableHeader>
      <TableBody>
        {cobros.map((cobro) => (
          <TableRow key={cobro.publicId}>
            <TableCell>
              <Link href={`/panel/cobros/${cobro.publicId}`} className="font-semibold text-petroleo hover:underline">
                #{cobro.folio}
              </Link>
            </TableCell>
            <TableCell className="max-w-xs truncate">{cobro.concepto}</TableCell>
            <TableCell className="text-right tabular-nums">
              <Monto centavos={cobro.montoCentavos} />
            </TableCell>
            <TableCell>
              <ChipEstado {...estadoParaDueno(cobro.estado)} />
            </TableCell>
            {mostrarAccionCopiar ? (
              <TableCell className="text-right">
                <BotonCopiarEnlaceCobro publicId={cobro.publicId} folio={cobro.folio} />
              </TableCell>
            ) : null}
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
}

function TarjetaCobro({
  cobro,
  mostrarAccionCopiar,
}: {
  cobro: CobroLista;
  mostrarAccionCopiar: boolean;
}) {
  return (
    <div className="flex min-w-0 flex-col gap-3 rounded-xl border border-line bg-white p-4">
      <Link href={`/panel/cobros/${cobro.publicId}`} className="flex min-h-11 min-w-0 flex-col gap-2">
        <div className="flex min-w-0 items-center justify-between gap-3">
          <span className="font-semibold text-petroleo">#{cobro.folio}</span>
          <Monto centavos={cobro.montoCentavos} className="font-semibold tabular-nums" />
        </div>
        <p className="break-words text-sm text-ink [overflow-wrap:anywhere]">{cobro.concepto}</p>
        <div>
          <ChipEstado {...estadoParaDueno(cobro.estado)} />
        </div>
      </Link>
      {mostrarAccionCopiar ? (
        <div className="flex min-w-0 items-center justify-between gap-2 border-t border-line/70 pt-2.5">
          <Link href={`/panel/cobros/${cobro.publicId}`} className="inline-flex min-h-11 items-center text-xs font-semibold text-petroleo hover:underline">
            Ver detalle
          </Link>
          <BotonCopiarEnlaceCobro publicId={cobro.publicId} folio={cobro.folio} />
        </div>
      ) : null}
    </div>
  );
}
