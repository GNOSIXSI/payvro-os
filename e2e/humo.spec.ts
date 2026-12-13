import { expect, test } from "@playwright/test";

test("home presents PAYVRO and the DEMO mode", async ({ page }) => {
  await page.goto("/");

  await expect(page).toHaveTitle("PAYVRO — Cobra con QR CoDi y verifica directo en banco");
  await expect(page.getByRole("img", { name: "PAYVRO" })).toBeVisible();
  await expect(page.getByText("Cobra y libera, sin comprobantes.")).toBeVisible();
  await expect(page.getByText("DEMO", { exact: true })).toBeVisible();
  await expect(page.getByRole("link", { name: "Probar demo en vivo" }).first()).toHaveAttribute("href", "/panel");
  await expect(page.getByRole("link", { name: "Ver repositorio" }).first()).toBeVisible();
  await expect(page.getByText("PAYVRO OS")).toHaveCount(0);
  await expect(page.getByText("PAYVRO · Hecho en México")).toBeVisible();
  await expect(
    page.getByText("Proyecto independiente. No afiliado ni respaldado por Banco de México, CoDi® ni Pey."),
  ).toBeVisible();
  await expect(page.getByRole("link", { name: "Panel de cobros" })).toHaveCount(0);
  await expect(page.getByRole("heading", { name: "El núcleo, en tu instalación." })).toHaveCount(0);
  await expect(page.getByText("Desliza para explorar")).toBeVisible();
  const codi = page.getByRole("heading", { name: "¿Sigues pagando pasarelas como Stripe o PayPal?" });
  await codi.scrollIntoViewIfNeeded();
  await expect(codi).toBeVisible();
  const como = page.getByRole("heading", { name: "Cómo funciona en 3 pasos." });
  await como.scrollIntoViewIfNeeded();
  await expect(como).toBeVisible();
  const mexico = page.getByRole("heading", { name: "Para el día a día en México." });
  await mexico.scrollIntoViewIfNeeded();
  await expect(mexico).toBeVisible();
  for (const nombre of ["Consultorios y especialistas", "Estudios y creadores", "Talleres y comercio local"]) {
    const tarjeta = page.getByText(nombre);
    await tarjeta.scrollIntoViewIfNeeded();
    await expect(tarjeta).toBeVisible();
  }
});

test("home auto-advances the phone demo through the four cobro phases", async ({ page }) => {
  await page.goto("/");

  const demo = page.getByRole("region", { name: "Comparación de cobro en celular" });
  await demo.evaluate((elemento) => elemento.scrollIntoView({ block: "center" }));
  await expect(demo).toBeVisible();
  await expect(demo.getByRole("button")).toHaveCount(0);
  await expect(demo.getByRole("region", { name: "Celular sin PAYVRO" })).toBeVisible();

  const celular = demo.getByRole("region", { name: "Celular del cobro" });
  await expect(celular.getByText("$450.00")).toBeVisible();
  await expect(celular.getByText("Dulces Ana — Ejemplo")).toBeVisible();

  const actual = celular.locator("[data-fase]");
  await expect(actual).toBeVisible();
  const antes = await actual.getAttribute("data-fase");
  expect(antes).toBeTruthy();
  await expect(actual).not.toHaveAttribute("data-fase", antes ?? "", { timeout: 8_000 });
});

test("the landing flow can be paused and resumed with an accessible control", async ({ page }) => {
  await page.goto("/");

  const flujo = page.locator("#como-funciona");
  await flujo.scrollIntoViewIfNeeded();
  const pausar = page.getByRole("button", { name: "Pausar animación" });
  await expect(pausar).toBeVisible();
  await expect(pausar).toHaveAttribute("aria-pressed", "false");
  await pausar.focus();
  await page.keyboard.press("Enter");

  const reanudar = page.getByRole("button", { name: "Reanudar animación" });
  await expect(reanudar).toHaveAttribute("aria-pressed", "true");
  const pasoActivo = () =>
    flujo.locator('ol > li[tabindex="0"]').evaluateAll((pasos) =>
      pasos.findIndex((paso) => paso.querySelector(".payvro-progreso") !== null),
    );
  const pasoPausado = await pasoActivo();
  expect(pasoPausado).toBeGreaterThanOrEqual(0);
  await page.waitForTimeout(3_500);
  expect(await pasoActivo()).toBe(pasoPausado);

  await reanudar.click();
  await expect(pausar).toHaveAttribute("aria-pressed", "false");
  await expect.poll(pasoActivo, { timeout: 6_000 }).not.toBe(pasoPausado);
});

test("home theme toggle stores the choice and flips the document", async ({ page }) => {
  await page.goto("/");

  const html = await page.request.get("/");
  expect(await html.text()).toContain("payvro_tema");

  const boton = page.getByRole("button", { name: "Cambiar tema" });
  await expect(boton).toBeVisible();
  const antes = await page.evaluate(() => document.documentElement.classList.contains("dark"));
  await boton.click();
  await expect
    .poll(() => page.evaluate(() => document.documentElement.classList.contains("dark")))
    .toBe(!antes);
  await expect
    .poll(() => page.evaluate(() => localStorage.getItem("payvro_tema")))
    .toBe(antes ? "claro" : "oscuro");

  const luna = boton.locator("svg").nth(0);
  const sol = boton.locator("svg").nth(1);
  if (antes) {
    await expect(sol).toBeHidden();
    await expect(luna).toBeVisible();
  } else {
    await expect(luna).toBeHidden();
    await expect(sol).toBeVisible();
  }
});

test("home does not scroll horizontally at 375 and 1280", async ({ page }) => {
  for (const ancho of [375, 1280] as const) {
    await page.setViewportSize({ width: ancho, height: 900 });
    await page.goto("/");
    await expect(page.getByRole("heading", { name: "Cobra y libera, sin comprobantes." })).toBeVisible();
    await expect
      .poll(() => page.evaluate(() => document.documentElement.scrollWidth))
      .toBeLessThanOrEqual(ancho + 1);
  }
});

test("stalled panel loading reveals retry and home escape after 4000ms, not before", async ({ page }) => {
  const inicio = new Date("2026-12-12T12:00:00Z");
  await page.clock.install({ time: inicio });
  await page.clock.pauseAt(inicio);
  await page.routeWebSocket(/\/sync/, () => {
    // Keep the Convex socket silent so PantallaCarga stays mounted.
  });

  await page.goto("/panel");
  await expect(page.getByRole("status")).toContainText("Preparando la cuenta de práctica…");
  await expect(page.getByRole("button", { name: "Reintentar" })).toHaveCount(0);
  await expect(page.getByRole("link", { name: "Volver al inicio" })).toHaveCount(0);

  await page.clock.runFor(3_900);
  await expect(page.getByRole("button", { name: "Reintentar" })).toHaveCount(0);
  await expect(page.getByRole("link", { name: "Volver al inicio" })).toHaveCount(0);

  await page.clock.runFor(200);
  await expect(page.getByRole("button", { name: "Reintentar" })).toBeVisible();
  const volver = page.getByRole("link", { name: "Volver al inicio" });
  await expect(volver).toHaveAttribute("href", "/");
  await volver.click();
  await expect(page).toHaveURL(/\/$/);
});

test("la portada publica descubrimiento e impide indexar el panel", async ({ page, request }) => {
  for (const ruta of ["/robots.txt", "/sitemap.xml", "/llms.txt", "/llms-full.txt", "/manifest.webmanifest"]) {
    const respuesta = await request.get(ruta);
    expect(respuesta.status(), ruta).toBe(200);
  }

  const robots = await (await request.get("/robots.txt")).text();
  expect(robots).toContain("Allow: /");
  expect(robots).not.toContain("Disallow:");
  expect(robots).toContain("Sitemap:");

  const mapa = await (await request.get("/sitemap.xml")).text();
  expect(mapa).toContain("<loc>");

  const manifest = await (await request.get("/manifest.webmanifest")).json();
  expect(manifest.name).toBe("PAYVRO");
  expect(manifest.short_name).toBe("PAYVRO");
  expect(manifest.theme_color).toBe("#076B76");
  expect(manifest.background_color).toBe("#F7F5F0");

  const inicio = await request.get("/");
  expect(inicio.headers()["strict-transport-security"]).toBe("max-age=63072000");
  expect(inicio.headers()["referrer-policy"]).toBe("strict-origin-when-cross-origin");

  for (const ruta of [
    "/panel",
    "/panel/no-existe",
    "/pagar/cob_e2e-no-existe",
    "/entrar",
    "/bienvenida",
  ]) {
    const respuesta = await request.get(ruta);
    expect(respuesta.headers()["x-robots-tag"], ruta).toBe("noindex, nofollow");
    if (ruta.startsWith("/panel") || ruta.startsWith("/pagar")) {
      expect(respuesta.headers()["referrer-policy"], ruta).toBe("no-referrer");
      expect(respuesta.headers()["cache-control"], ruta).toContain("no-store");
    }
  }

  const panel = await request.get("/panel");
  expect(panel.headers()["x-robots-tag"]).toBe("noindex, nofollow");
  expect(panel.headers()["referrer-policy"]).toBe("no-referrer");

  await page.goto("/");
  await expect(page.getByText("PAYVRO OS")).toHaveCount(0);
  const bloques = await page.locator('script[type="application/ld+json"]').evaluateAll((nodos) =>
    nodos.map((nodo) => nodo.textContent ?? ""),
  );
  const tipos = new Set<string>();
  for (const bloque of bloques) {
    const dato = JSON.parse(bloque) as {
      "@type"?: string | string[];
      "@graph"?: Array<{ "@type"?: string }>;
    };
    const propios = Array.isArray(dato["@type"]) ? dato["@type"] : dato["@type"] ? [dato["@type"]] : [];
    for (const tipo of propios) tipos.add(tipo);
    for (const nodo of dato["@graph"] ?? []) {
      if (typeof nodo["@type"] === "string") tipos.add(nodo["@type"]);
    }
  }
  for (const tipo of ["SoftwareApplication", "SoftwareSourceCode", "FAQPage", "Organization"]) {
    expect(tipos.has(tipo)).toBe(true);
  }
});

test("home no muestra el video y las cuatro preguntas se pueden abrir y cerrar", async ({ page }) => {
  await page.goto("/");

  await expect(page.locator("#demo-video")).toHaveCount(0);
  await expect(page.getByRole("navigation", { name: "Navegación principal" }).getByRole("link")).toHaveText([
    "Producto",
    "Por qué CoDi",
    "Cómo funciona",
    "Casos",
    "Preguntas",
  ]);
  await expect(
    page.locator("footer").locator(
      'a[href="#producto"], a[href="#por-que-codi"], a[href="#como-funciona"], a[href="#preguntas"], a[href="https://github.com/GNOSIXSI/payvro-os"]',
    ),
  ).toHaveText(["Producto", "Por qué CoDi", "Cómo funciona", "Preguntas", "GitHub"]);

  const preguntas = page.locator("#preguntas");
  const acordeon = preguntas.locator("details");
  await expect(acordeon).toHaveCount(4);

  const primera = preguntas.locator("summary").first();
  const respuesta = preguntas.getByText(
    "No. Cobras con QR CoDi sin comisión y el dinero llega directo a tu cuenta bancaria, sin intermediarios ni retenciones.",
    { exact: true },
  );
  await expect(respuesta).toBeHidden();
  await primera.click();
  await expect(respuesta).toBeVisible();
  await primera.click();
  await expect(respuesta).toBeHidden();
});

test("panel v2 navigation covers all 4 routes, cobros search/filter, grounded agent sessions, and sign-out", async ({ page }) => {
  test.setTimeout(90_000);
  await page.setViewportSize({ width: 1280, height: 900 });
  const { entrarAlPanel } = await import("./entrar-panel");
  await entrarAlPanel(page);

  const aside = page.getByRole("complementary");
  await aside.getByRole("link", { name: "Cobros", exact: true }).click();
  await expect(page).toHaveURL(/\/panel\/cobros$/);
  await expect(page.getByRole("heading", { name: "Cobros" })).toBeVisible();

  await aside.getByRole("link", { name: "Agente", exact: true }).click();
  await expect(page).toHaveURL(/\/panel\/asistente$/);
  await expect(page.getByRole("heading", { name: "¿En qué te ayudo con tus cobros hoy?" })).toBeVisible();

  await aside.getByRole("button", { name: /^PAYVRO · / }).click();
  await page.getByRole("menuitem", { name: "Ajustes" }).click();
  await expect(page).toHaveURL(/\/panel\/ajustes$/);
  await expect(page.getByRole("heading", { name: "Ajustes" })).toBeVisible();

  // Create two cobros to exercise /panel/cobros search and filter pills.
  await page.goto("/panel/nuevo");
  await page.getByLabel("Concepto").fill("Consulta dental");
  await page.getByLabel("Monto").fill("450");
  await page.getByRole("button", { name: "Crear cobro" }).click();
  await expect(page).toHaveURL(/\/panel\/cobros\/cob_/, { timeout: 20_000 });

  await page.goto("/panel/nuevo");
  await page.getByLabel("Concepto").fill("Limpieza express");
  await page.getByLabel("Monto").fill("200");
  await page.getByRole("button", { name: "Crear cobro" }).click();
  await expect(page).toHaveURL(/\/panel\/cobros\/cob_/, { timeout: 20_000 });

  await page.goto("/panel/cobros");
  const tabla = page.getByRole("table");
  await expect(tabla.getByText("Consulta dental")).toBeVisible();
  await expect(tabla.getByText("Limpieza express")).toBeVisible();

  const buscador = page.getByLabel("Buscar por concepto o folio");
  await buscador.fill("dental");
  await expect(tabla.getByText("Consulta dental")).toBeVisible();
  await expect(tabla.getByText("Limpieza express")).toHaveCount(0);
  await buscador.fill("");

  await page.getByRole("button", { name: /Esperando pago/ }).click();
  await expect(tabla.getByText("Consulta dental")).toBeVisible();

  // Exercise /panel/asistente persistent sessions + grounded reply + pre-filled cobro draft.
  await aside.getByRole("link", { name: "Agente", exact: true }).click();
  await expect(page).toHaveURL(/\/panel\/asistente$/);
  await page.getByRole("button", { name: "+ Nueva" }).click();
  await page.getByLabel("Escribe tu consulta al Agente").fill("Resumen de hoy");
  await page.getByRole("button", { name: "Enviar" }).click();
  await expect(page.getByText("Total registrados:")).toBeVisible({ timeout: 15_000 });

  // Persistence check across full reload.
  await page.reload();
  await expect(page.getByText("Total registrados:")).toBeVisible({ timeout: 15_000 });

  // Draft cobro flow pre-fills /panel/nuevo in 1 click.
  await page.getByLabel("Escribe tu consulta al Agente").fill("Prepara cobro de $450 por Consulta");
  await page.getByRole("button", { name: "Enviar" }).click();
  const abrirPrellenado = page.getByRole("link", { name: /Abrir cobro prellenado/ });
  await expect(abrirPrellenado).toBeVisible({ timeout: 15_000 });
  await abrirPrellenado.click();
  await expect(page).toHaveURL(/\/panel\/nuevo\?concepto=Consulta&monto=450$/);
  await expect(page.getByLabel("Concepto")).toHaveValue("Consulta");
  await expect(page.getByLabel("Monto")).toHaveValue("450");

  await aside.getByRole("button", { name: /^PAYVRO · / }).click();
  await page.getByRole("menuitem", { name: "Cerrar sesión" }).click();
  await expect(page).toHaveURL(/\/$/);
  await expect(page.getByText("Cobra y libera, sin comprobantes.")).toBeVisible();
});
