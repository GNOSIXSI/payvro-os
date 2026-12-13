import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";

const root = resolve(process.cwd());

describe("logo oscuro del sidebar y loops de la landing", () => {
  it("mantiene los 4 colores del isotipo en payvro-logo-oscuro.svg y solo deja PAYVRO en blanco", () => {
    const svg = readFileSync(resolve(root, "public/brand/payvro-logo-oscuro.svg"), "utf8");
    for (const color of ["#00B8B2", "#EF006D", "#FFC400", "#FF7900"]) {
      expect(svg).toContain(`fill="${color}"`);
    }
    expect(svg).toContain('fill="#FFFFFF"');
  });

  it("sincroniza payvro-progreso a 3.2s y mantiene loops continuos en globals.css y FlujoPasosLanding", () => {
    const css = readFileSync(resolve(root, "app/globals.css"), "utf8");
    expect(css).toMatch(/\.payvro-progreso\s*\{[\s\S]*?3\.2s/);
    expect(css).toMatch(/payvro-hero-respira[^;]*infinite/);
    expect(css).toMatch(/payvro-escaneo[^;]*infinite/);
    const flujo = readFileSync(resolve(root, "components/flujo-pasos-landing.tsx"), "utf8");
    expect(flujo).toContain("}, 3200);");
    expect(flujo).not.toContain("onMouseEnter={() => setPausado(true)}");
    expect(flujo).not.toContain('onFocus={() => setPausado(true)}');
    expect(flujo).not.toContain('onBlur={() => setPausado(false)}');
    expect(flujo).toContain('type="button"');
    expect(flujo).toContain("aria-pressed={pausado}");
    expect(flujo).toContain('"Pausar animación"');
    expect(flujo).toContain('"Reanudar animación"');
    expect(flujo).toContain("onClick={() => setPausado((actual) => !actual)}");
    expect(flujo).toContain("animationPlayState: pausado ? \"paused\" : \"running\"");
  });
});
