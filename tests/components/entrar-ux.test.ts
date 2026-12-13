import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  auth: { isLoaded: false, isSignedIn: false },
  replace: vi.fn(),
}));

vi.mock("@clerk/react", () => ({ useAuth: () => mocks.auth }));
vi.mock("@clerk/nextjs", () => ({
  SignIn: () => React.createElement("div", { "data-component": "clerk-sign-in" }),
}));
vi.mock("next/navigation", () => ({ useRouter: () => ({ replace: mocks.replace }) }));

vi.mock("next/image", () => ({
  default: (props: Record<string, unknown>) =>
    React.createElement("img", {
      src: String(props.src ?? ""),
      alt: String(props.alt ?? ""),
      "aria-hidden": props["aria-hidden"],
      className: props.className,
    }),
}));

import { CargaAcceso, CargaPayvro } from "../../components/carga-payvro";
import { EntrarClerk } from "../../components/entrar-clerk";

const root = resolve(process.cwd());
const leer = (ruta: string) => readFileSync(resolve(root, ruta), "utf8");

describe("pantalla /entrar", () => {
  it("deja un solo h1 accesible y no muestra el texto Entrar al panel", () => {
    const pagina = leer("app/entrar/[[...rest]]/page.tsx");

    expect(pagina).toContain('<h1 className="sr-only">Inicia sesión en PAYVRO</h1>');
    expect(pagina).toContain("payvro-entrar-marca");
    expect(pagina).not.toContain("Entrar al panel");
  });

  it("encadena marca, tarjeta de Clerk y llegada al panel con transform y opacidad", () => {
    const clerk = leer("components/entrar-clerk.tsx");
    const panel = leer("components/shell-panel.tsx");
    const css = leer("app/globals.css");

    expect(clerk).toContain('mensaje="Abriendo PAYVRO…"');
    expect(clerk).toContain("payvro-entrar-tarjeta");
    expect(clerk).not.toContain("CargaSeccion");
    expect(clerk).not.toContain("Entrar al panel");
    expect(panel).toContain("payvro-panel-llegada");

    for (const clase of ["payvro-entrar-marca", "payvro-entrar-tarjeta", "payvro-panel-llegada"]) {
      expect(css).toMatch(new RegExp(`\\.${clase}\\s*\\{[^}]*var\\(--ease-out\\)`));
      expect(css).toMatch(new RegExp(`\\.${clase}\\s*\\{[^}]*([12]\\d\\d|300)ms`));
    }
    expect(css).toMatch(/@keyframes payvro-entrada-suave[\s\S]*translate3d/);
    expect(css).toMatch(/@keyframes payvro-panel-llegada[\s\S]*translate3d/);

    const reducido = css.slice(css.indexOf("@media (prefers-reduced-motion: reduce)"));
    expect(reducido).toContain(".payvro-entrar-marca");
    expect(reducido).toContain(".payvro-entrar-tarjeta");
    expect(reducido).toContain(".payvro-panel-llegada");
    expect(reducido).toContain(".payvro-carga-minima");
  });
});

describe("transición desde /entrar", () => {
  it("mientras Clerk hidrata muestra solo el esqueleto estructural, no el formulario oculto", () => {
    mocks.auth.isLoaded = false;
    mocks.auth.isSignedIn = false;
    const html = renderToStaticMarkup(React.createElement(EntrarClerk));

    expect(html.match(/role="status"/g)).toHaveLength(1);
    expect(html).toContain("Cargando formulario de acceso…");
    expect(html).not.toContain('data-component="clerk-sign-in"');
    expect(html).not.toContain("payvro-carga-minima");
    expect(html).not.toContain("Abriendo PAYVRO…");
  });

  it("cuando la sesión ya existe muestra una sola transición y no monta Clerk ni su redirect", () => {
    mocks.auth.isLoaded = true;
    mocks.auth.isSignedIn = true;
    const html = renderToStaticMarkup(React.createElement(EntrarClerk));
    const source = leer("components/entrar-clerk.tsx");

    expect(html.match(/role="status"/g)).toHaveLength(1);
    expect(html).toContain("Abriendo PAYVRO…");
    expect(html).not.toContain('data-component="clerk-sign-in"');
    expect(html).not.toContain("Cargando acceso…");
    expect(source).not.toContain("forceRedirectUrl");
  });

  it("cuando Clerk está listo muestra el formulario sin otro loader", () => {
    mocks.auth.isLoaded = true;
    mocks.auth.isSignedIn = false;
    const html = renderToStaticMarkup(React.createElement(EntrarClerk));

    expect(html).toContain('data-component="clerk-sign-in"');
    expect(html).not.toContain('role="status"');
  });
});

describe("transición al panel", () => {
  it("muestra el isotipo de color, la barra y Abriendo PAYVRO sin el texto Entrar al panel", () => {
    const html = renderToStaticMarkup(React.createElement(CargaPayvro, { mensaje: "Abriendo PAYVRO…" }));

    expect(html).toContain('role="status"');
    expect(html).toContain("/brand/payvro-isotipo-color.svg");
    expect(html).toContain("payvro-isotipo-pulso");
    expect(html).toContain("payvro-progreso");
    expect(html).toContain("#00B8B2");
    expect(html).toContain("#EF006D");
    expect(html).toContain("#FFC400");
    expect(html).toContain("#FF7900");
    expect(html).toContain("Abriendo PAYVRO…");
    expect(html).not.toContain("Entrar al panel");
  });

  it("hidrata Clerk con un loader sin isotipo ni caja con borde", () => {
    const html = renderToStaticMarkup(React.createElement(CargaAcceso));

    expect(html).toContain('role="status"');
    expect(html).toContain("payvro-carga-minima");
    expect(html).toContain("Cargando acceso…");
    expect(html).not.toContain("payvro-isotipo");
    expect(html).not.toContain("/brand/payvro-isotipo-color.svg");
    expect(html).not.toContain("border");
    expect(html).not.toContain("Entrar al panel");
  });
});
