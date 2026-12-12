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
  await expect(preview).toBeVisible();

  const pasoVerificacion = preview.getByRole("button", { name: /2\. api\.pey\.mx/ });
  await pasoVerificacion.click();
  await expect(pasoVerificacion).toHaveAttribute("aria-current", "step");
  await expect(preview.getByText("GET api.pey.mx")).toBeVisible();
  await expect(preview.getByText("pago.verificado")).toBeVisible();

  const pasoResultado = preview.getByRole("button", { name: /3\. Resultado/ });
  await pasoResultado.click();
  await expect(pasoResultado).toHaveAttribute("aria-current", "step");
  await expect(preview.getByText("Liberado una sola vez")).toBeVisible();
  await expect(preview.getByText("cobro.liberado")).toBeVisible();

  await preview.getByRole("button", { name: "Pago anómalo" }).click();
  await expect(preview.getByText("Cuarentena automática: En revisión")).toBeVisible();
  await expect(preview.getByText("Diferencia de monto detectada en el servidor")).toBeVisible();
  await expect(preview.getByText("cobro.en_revision")).toBeVisible();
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
