import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";

vi.mock("next/image", () => ({
  default: (props: Record<string, unknown>) =>
    React.createElement("img", {
      src: String(props.src ?? ""),
      alt: String(props.alt ?? ""),
    }),
}));

vi.mock("next/link", () => ({
  default: ({ href, children, ...rest }: { href: string; children?: React.ReactNode }) =>
    React.createElement("a", { href, ...rest }, children),
}));

vi.mock("@clerk/react", () => ({
  useClerk: () => ({ signOut: async () => undefined }),
}));

import { ConfirmacionBorradoSesion } from "../../components/espacio-agente";
import { MenuPerfil } from "../../components/menu-perfil";
import { PASOS_GUIA, debeMostrarOnboarding } from "../../components/onboarding-panel";

describe("ConfirmacionBorradoSesion", () => {
  it("pide confirmación con Cancelar y Eliminar en rojo", () => {
    const html = renderToStaticMarkup(
      React.createElement(ConfirmacionBorradoSesion, {
        onCancelar: () => undefined,
        onEliminar: () => undefined,
      }),
    );

    expect(html).toContain("¿Seguro que quieres eliminarla? No podrás consultarla otra vez.");
    expect(html).toContain("Cancelar");
    expect(html).toContain("Eliminar");
    expect(html).toContain("bg-[#B42318]");
  });
});

describe("MenuPerfil", () => {
  it("abre Ajustes, tema, guía y Cerrar sesión hacia / con hover rojo", () => {
    const html = renderToStaticMarkup(
      React.createElement(MenuPerfil, { nombre: "Mi negocio", abiertoInicial: true }),
    );

    expect(html).toContain('aria-label="PAYVRO · Mi negocio"');
    expect(html).toContain(">Mi negocio<");
    expect(html).toContain('href="/panel/ajustes"');
    expect(html).toContain("Ajustes");
    expect(html).toContain("Tema Claro / Oscuro");
    expect(html).toContain("Guía rápida");
    expect(html).toContain('role="separator"');
    expect(html).toContain('href="/"');
    expect(html).toContain("Cerrar sesión");
    expect(html).toContain("hover:bg-[#FDECEC]");
    expect(html).toContain("hover:text-[#9F1239]");
  });
});

describe("debeMostrarOnboarding", () => {
  it("no se abre solo bajo webdriver ni si ya se omitió o terminó", () => {
    expect(PASOS_GUIA).toHaveLength(3);
    expect(debeMostrarOnboarding(true, null)).toBe(false);
    expect(debeMostrarOnboarding(false, null)).toBe(true);
    expect(debeMostrarOnboarding(false, "omitido")).toBe(false);
    expect(debeMostrarOnboarding(false, "listo")).toBe(false);
  });
});
