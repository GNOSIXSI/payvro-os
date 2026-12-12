"use client";

import { useQuery } from "convex/react";
import { useCallback, useEffect, useState } from "react";
import type { CobroLista } from "@/components/tabla-cobros";
import { api } from "@/convex/_generated/api";
import { esEstadoCobro } from "@/lib/estados";
import { HAY_CONVEX } from "@/lib/hay-convex";
import {
  cursoresActivos,
  serieDeRecibidas,
  TAMANO_PAGINA_SERIE,
  type EstadoPaginas,
  type PaginaLista,
} from "@/lib/paginas-serie";
import { leerMarcas } from "@/lib/serie";

export function useSerieCobros(): {
  estado: EstadoPaginas<CobroLista>;
  cursores: (string | null)[];
  reportar: (indice: number, pagina: PaginaLista<CobroLista>) => void;
} {
  const [paginas, setPaginas] = useState<(PaginaLista<CobroLista> | null)[]>([]);
  const reportar = useCallback((indice: number, pagina: PaginaLista<CobroLista>) => {
    setPaginas((previas) => reemplazarPagina(previas, indice, pagina));
  }, []);

  return { estado: serieDeRecibidas(paginas), cursores: cursoresActivos(paginas), reportar };
}

export function SuscripcionesCobros({
  cursores,
  onPagina,
}: {
  cursores: readonly (string | null)[];
  onPagina: (indice: number, pagina: PaginaLista<CobroLista>) => void;
}) {
  return (
    <>
      {cursores.map((cursor, indice) => (
        <SuscripcionPagina
          key={`${indice}:${cursor ?? ""}`}
          indice={indice}
          cursor={cursor}
          onPagina={onPagina}
        />
      ))}
    </>
  );
}

function SuscripcionPagina({
  indice,
  cursor,
  onPagina,
}: {
  indice: number;
  cursor: string | null;
  onPagina: (indice: number, pagina: PaginaLista<CobroLista>) => void;
}) {
  const lista = useQuery(
    api.cobros.listar,
    HAY_CONVEX ? { paginationOpts: { numItems: TAMANO_PAGINA_SERIE, cursor } } : "skip",
  );
  const pagina = paginaSiLista(lista);

  useEffect(() => {
    if (pagina) {
      onPagina(indice, pagina);
    }
  }, [pagina, indice, onPagina]);

  return null;
}

function reemplazarPagina(
  previas: (PaginaLista<CobroLista> | null)[],
  indice: number,
  pagina: PaginaLista<CobroLista>,
): (PaginaLista<CobroLista> | null)[] {
  const actual = previas[indice] ?? null;
  if (actual && firmaPagina(actual) === firmaPagina(pagina)) {
    return previas;
  }
  const siguiente = previas.slice();
  siguiente[indice] = pagina;
  return siguiente;
}

function firmaPagina(pagina: PaginaLista<CobroLista>): string {
  return JSON.stringify({
    isDone: pagina.isDone,
    continueCursor: pagina.continueCursor,
    page: pagina.page,
  });
}

function paginaSiLista(
  lista:
    | {
        page: Parameters<typeof cobrosDePagina>[0];
        isDone: boolean;
        continueCursor: string;
      }
    | undefined,
): PaginaLista<CobroLista> | null {
  if (!lista) {
    return null;
  }
  return {
    page: cobrosDePagina(lista.page),
    isDone: lista.isDone,
    continueCursor: lista.continueCursor,
  };
}

function cobrosDePagina(
  page: Array<{
    publicId: string;
    folio: number;
    concepto: string;
    montoCentavos: number;
    estado: string;
    alerta?: "pago_duplicado";
    creadoEn: number;
  }>,
): CobroLista[] {
  const filas: CobroLista[] = [];
  for (const fila of page) {
    if (!esEstadoCobro(fila.estado)) {
      continue;
    }
    filas.push({
      publicId: fila.publicId,
      folio: fila.folio,
      concepto: fila.concepto,
      montoCentavos: fila.montoCentavos,
      estado: fila.estado,
      alerta: fila.alerta,
      creadoEn: fila.creadoEn,
      ...leerMarcas(fila),
    });
  }
  return filas;
}
