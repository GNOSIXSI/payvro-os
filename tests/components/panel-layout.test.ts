import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";

vi.mock("convex/react", () => ({ useQuery: () => undefined }));
vi.mock("next/navigation", () => ({ useRouter: () => ({ replace: vi.fn() }) }));
vi.mock("@/lib/hay-convex", () => ({ HAY_CONVEX: true }));
vi.mock("@/components/alta-local", () => ({
  decidirAlta: () => ({ mostrarAsistente: false, nombre: "PAYVRO" }),
  useFotoAlta: () => ({ lista: true, alta: null }),
}));
vi.mock("@/components/shell-panel", () => ({
  ShellPanel: ({ children }: { children: React.ReactNode }) =>
    React.createElement("div", { "data-shell-panel": "visible" }, children),
}));

import PanelLayout from "../../app/(dueno)/panel/layout";

describe("transición al panel", () => {
  it("mantiene ShellPanel visible mientras negocio sigue cargando", () => {
    const html = renderToStaticMarkup(
      React.createElement(PanelLayout, null, React.createElement("p", null, "Contenido de ruta")),
    );

    expect(html).toContain('data-shell-panel="visible"');
    expect(html).toContain("Contenido de ruta");
    expect(html).not.toContain("Abriendo tu panel…");
    expect(html).not.toContain('min-h-screen w-full items-center justify-center');
  });
});
