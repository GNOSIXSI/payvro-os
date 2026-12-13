import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";

vi.mock("next/image", () => ({ default: () => null }));

import {
  EsqueletoAjustes,
  EsqueletoAsistente,
  EsqueletoCobros,
  EsqueletoDetalleCobro,
  EsqueletoEntrar,
  EsqueletoInicio,
} from "../../components/esqueletos-panel";

const skeletons = [
  ["entrar", EsqueletoEntrar],
  ["inicio", EsqueletoInicio],
  ["cobros", EsqueletoCobros],
  ["detalle de cobro", EsqueletoDetalleCobro],
  ["ajustes", EsqueletoAjustes],
  ["asistente", EsqueletoAsistente],
] as const;

describe("skeletons estructurales del panel", () => {
  it.each(skeletons)("%s es accesible y respeta movimiento reducido", (_nombre, Skeleton) => {
    const html = renderToStaticMarkup(React.createElement(Skeleton));

    expect(html.match(/role="status"/g)).toHaveLength(1);
    expect(html).toMatch(/<[^>]+class="[^"]*sr-only[^"]*"[^>]*>[^<]+<\//);
    expect(html).toContain("motion-safe:animate-pulse");
    expect(html).toContain("bg-ink/[0.07]");
    expect(html).toContain("dark:bg-white/[0.08]");
    expect(html).toContain("border-line");
  });

  it("conserva la geometría principal de Inicio, cobros y detalle", () => {
    const inicio = renderToStaticMarkup(React.createElement(EsqueletoInicio));
    const cobros = renderToStaticMarkup(React.createElement(EsqueletoCobros));
    const detalle = renderToStaticMarkup(React.createElement(EsqueletoDetalleCobro));

    expect(inicio).toContain("lg:grid-cols-4");
    expect(inicio).toContain("Últimos cobros");
    expect(inicio.match(/data-skeleton-row=/g)).toHaveLength(5);
    expect(cobros).toContain("Filtros de cobros");
    expect(cobros).toContain("data-skeleton-table");
    expect(detalle).toContain("Seguimiento del cobro");
    expect(detalle).toContain("Bitácora");
  });
});
