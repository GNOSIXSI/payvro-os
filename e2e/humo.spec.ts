import { expect, test } from "@playwright/test";

test("home presents PAYVRO and the DEMO mode", async ({ page }) => {
  await page.goto("/");

  await expect(page.getByRole("img", { name: "PAYVRO" })).toBeVisible();
  await expect(page.getByText("Cobra y libera, sin comprobantes.")).toBeVisible();
  await expect(page.getByText("DEMO", { exact: true })).toBeVisible();
  await expect(page.getByRole("link", { name: "Ir al panel" })).toHaveAttribute("href", "/panel");
});

test("home interactive preview steps through verification, release, and quarantine", async ({ page }) => {
  await page.goto("/");

  const preview = page.getByRole("region", { name: "Vista previa interactiva de un cobro en PAYVRO OS" });
  await preview.evaluate((elemento) => elemento.scrollIntoView({ block: "center" }));
  await expect(preview).toBeVisible();
  await expect(preview.getByRole("button", { name: /Pausar|Reanudar/ })).toHaveCount(0);

  const celular = page.getByRole("region", { name: "Lo que ve tu cliente en el celular" });
  await expect(celular).toBeVisible();
  await expect(celular.getByText("/pagar/cob_0142")).toBeVisible();
  await expect(celular.getByText("$450.00")).toBeVisible();
  await expect(preview.getByRole("group", { name: "Pasos del cobro" })).toBeVisible();
  await expect(preview.getByRole("group", { name: "Escenario de demostración" })).toBeVisible();

  const pasoVerificacion = preview.getByRole("button", { name: "2. Verificación api.pey.mx" });
  await pasoVerificacion.click();
  await expect(pasoVerificacion).toHaveAttribute("aria-current", "step");
  await expect(preview.getByText("GET api.pey.mx")).toBeVisible();
  await expect(preview.getByText("pago.verificado")).toBeVisible();
  await expect(celular.getByText("Verificando en tu banco…")).toBeVisible();

  const pasoLiberado = preview.getByRole("button", { name: "3. Liberado" });
  await pasoLiberado.click();
  await expect(pasoLiberado).toHaveAttribute("aria-current", "step");
  await expect(preview.getByText("Liberado una sola vez")).toBeVisible();
  await expect(preview.getByText("cobro.liberado")).toBeVisible();
  await expect(celular.getByText("Pago verificado", { exact: true })).toBeVisible();

  await expect(preview.getByRole("button", { name: "Pago exacto" })).toHaveAttribute("aria-pressed", "true");
  const anomalo = preview.getByRole("button", { name: "Pago anómalo (En revisión)" });
  await anomalo.click();
  await expect(anomalo).toHaveAttribute("aria-pressed", "true");
  await expect(preview.getByText("Cuarentena automática: En revisión")).toBeVisible();
  await expect(preview.getByText("Diferencia de monto detectada en el servidor")).toBeVisible();
  await expect(preview.getByText("cobro.en_revision")).toBeVisible();
  await expect(celular.getByText("Estamos revisando tu pago")).toBeVisible();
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

test("home embeds the 15-second PAYVRO OS intro video", async ({ page }) => {
  await page.goto("/");

  const titulo = page.getByRole("heading", { name: "Míralo en 15 segundos." });
  await titulo.evaluate((elemento) => elemento.scrollIntoView({ block: "center" }));
  await expect(titulo).toBeVisible();
  const video = page.locator('video[src="/media/payvro-os-intro.mp4"]');
  await expect(video).toBeVisible();
  await expect(video).toHaveAttribute("poster", "/media/payvro-os-poster.png");
  await expect(video).toHaveAttribute("controls", "");
  await expect(video).toHaveAttribute("playsinline", "");
  await expect(video).toHaveAttribute("preload", "metadata");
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
  await expect(page.getByRole("heading", { name: "Agente", exact: true })).toBeVisible();

  await aside.getByRole("link", { name: "Ajustes", exact: true }).click();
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
  await page.getByRole("complementary", { name: "Sesiones del Agente" }).getByRole("button", { name: "Nueva sesión" }).click();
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

  // Sign-out / Salir al inicio returns cleanly to public landing "/".
  await aside.getByRole("link", { name: "Salir al inicio" }).click();
  await expect(page).toHaveURL(/\/$/);
  await expect(page.getByText("Cobra y libera, sin comprobantes.")).toBeVisible();
});
