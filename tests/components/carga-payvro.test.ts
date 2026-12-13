import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";

vi.mock("next/image", () => ({
  default: (props: Record<string, unknown>) =>
    React.createElement("img", {
      src: String(props.src ?? ""),
      alt: String(props.alt ?? ""),
      "aria-hidden": props["aria-hidden"],
      className: props.className,
    }),
}));

vi.mock("next/link", () => ({
  default: ({ href, children, ...rest }: { href: string; children?: React.ReactNode }) =>
    React.createElement("a", { href, ...rest }, children),
}));

import { CargaAcceso, CargaPayvro, CargaSeccion, PantallaCarga } from "../../components/carga-payvro";

describe("PantallaCarga", () => {
  it("renders the PAYVRO isotipo and status without escape clutter on initial load", () => {
    const html = renderToStaticMarkup(React.createElement(PantallaCarga, { mensaje: "Abriendo tu panel…" }));

    expect(html).toContain('role="status"');
    expect(html).toContain("/brand/payvro-isotipo-color.svg");
    expect(html).toContain("Abriendo tu panel…");
    expect(html).not.toContain("Volver al inicio");
    expect(html).not.toContain("Reintentar");
  });

  it("renders alert role with retry and home escape links on error", () => {
    const html = renderToStaticMarkup(
      React.createElement(PantallaCarga, {
        mensaje: "No se pudo cargar la cuenta.",
        error: true,
      }),
    );

    expect(html).toContain('role="alert"');
    expect(html).toContain("No se pudo cargar la cuenta.");
    expect(html).toContain("Reintentar");
    expect(html).toContain('href="/"');
    expect(html).toContain("Volver al inicio");
  });

  it("exposes retry and home escape affordance when loading stalls", () => {
    const html = renderToStaticMarkup(
      React.createElement(PantallaCarga, {
        mensaje: "Abriendo tu panel…",
        mostrarSalida: true,
      }),
    );

    expect(html).toContain('role="status"');
    expect(html).toContain("Reintentar");
    expect(html).toContain('href="/"');
    expect(html).toContain("Volver al inicio");
  });
});

describe("CargaPayvro", () => {
  it("muestra el isotipo y Preparando tu panel sin salida de reintento", () => {
    const html = renderToStaticMarkup(React.createElement(CargaPayvro));

    expect(html.match(/role="status"/g)).toHaveLength(1);
    expect(html).toContain("/brand/payvro-isotipo-color.svg");
    expect(html).toContain("payvro-isotipo-pulso");
    expect(html).toContain("Preparando tu panel…");
    expect(html).not.toContain("Reintentar");
    expect(html).not.toContain("Volver al inicio");
  });
});

describe("CargaAcceso", () => {
  it("conserva la exportación compacta accesible para callers existentes", () => {
    const html = renderToStaticMarkup(React.createElement(CargaAcceso));

    expect(html).toContain('role="status"');
    expect(html).toContain("Cargando acceso…");
  });
});

describe("CargaSeccion", () => {
  it("renders inline section loading with the PAYVRO isotipo and status message", () => {
    const html = renderToStaticMarkup(React.createElement(CargaSeccion, { mensaje: "Cargando cobros…" }));

    expect(html).toContain('role="status"');
    expect(html).toContain("/brand/payvro-isotipo-color.svg");
    expect(html).toContain("Cargando cobros…");
  });
});
