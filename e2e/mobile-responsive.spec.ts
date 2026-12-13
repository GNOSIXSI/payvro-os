import { expect, test, type Page } from "@playwright/test";
import { entrarAlPanel } from "./entrar-panel";

const VIEWPORT = { width: 390, height: 844 } as const;
const RUTAS_MOBILE = [
  "/",
  "/panel",
  "/panel/nuevo",
  "/panel/cobros",
  "/panel/asistente",
  "/panel/ajustes",
] as const;

test("interfaces móviles y progresión reactiva de estados del cobro", async ({ page, context }) => {
  test.setTimeout(120_000);
  await page.setViewportSize(VIEWPORT);
  await entrarAlPanel(page);

  for (const ruta of RUTAS_MOBILE) {
    await page.goto(ruta);
    await expect(page.getByRole("heading").first()).toBeVisible();
    await esperarSinDesborde(page);
    if (ruta === "/panel/asistente") {
      const sesiones = page.getByRole("button", { name: /^Sesiones \(/ });
      await sesiones.click();
      const cajon = page.getByRole("complementary", { name: "Sesiones del Agente" });
      await expect(cajon).toBeVisible();
      await esperarSinDesborde(page);
      await cajon.getByRole("button", { name: "Cerrar" }).click();
      await page.getByRole("button", { name: "+ Nueva" }).click();
      const entrada = page.getByLabel("Escribe tu consulta al Agente");
      await entrada.fill("a".repeat(275));
      await expect(page.getByText("275/280")).toBeVisible();
      await expect(page.getByRole("button", { name: "Enviar" }).locator("svg")).toBeVisible();
      await entrada.fill("Resumen de hoy");
      await expect(page.getByText("275/280")).toHaveCount(0);
      await page.getByRole("button", { name: "Enviar" }).click();
      await expect(page.getByText("Total registrados:")).toBeVisible({ timeout: 15_000 });
      await esperarSinDesborde(page);
    }
  }

  await crearCobro(page, "Pedido móvil pagado");
  const cobroPagado = page.url().split("/").pop() ?? "";
  await page.goto("/panel/cobros");
  await expect(page.getByRole("link", { name: /Pedido móvil pagado/ })).toBeVisible();
  await esperarSinDesborde(page);
  await page.goto(`/panel/cobros/${cobroPagado}`);
  const progresoDueno = page.getByRole("region", { name: "Progreso del cobro" });
  await expect(progresoDueno.locator('[aria-current="step"]')).toContainText("Esperando pago CoDi");
  await expect(page.locator("main header")).not.toContainText(/#\d+/);
  for (const nombre of ["Copiar link", "Copiar resumen", "Descargar QR (PNG)", "Ocultar QR", "Exportar PDF", "Enviar por WhatsApp"]) {
    const accion = page.getByRole(nombre.includes("WhatsApp") ? "link" : "button", { name: nombre, exact: true });
    await expect(accion).toHaveCSS("height", "44px");
  }
  await esperarSinDesborde(page);

  const pagadorPagado = await context.newPage();
  await pagadorPagado.setViewportSize(VIEWPORT);
  await pagadorPagado.goto(`/pagar/${cobroPagado}`);
  const progresoPagador = pagadorPagado.getByRole("region", { name: "Progreso del pago" });
  await expect(progresoPagador).toContainText("QR listo");
  await expect(progresoPagador).toContainText("Verificando en banco");
  await esperarSinDesborde(pagadorPagado);

  await pagadorPagado.getByRole("button", { name: "Simular pago", exact: true }).click();
  await expect(progresoPagador).toContainText("Confirmado", { timeout: 20_000 });
  await expect(progresoDueno).toContainText("Liberado ✓ — completado", { timeout: 20_000 });
  await esperarSinDesborde(page);
  await esperarSinDesborde(pagadorPagado);
  await pagadorPagado.close();

  await crearCobro(page, "Pedido móvil revisión");
  const cobroRevision = page.url().split("/").pop() ?? "";
  const progresoRevisionDueno = page.getByRole("region", { name: "Progreso del cobro" });
  const pagadorRevision = await context.newPage();
  await pagadorRevision.setViewportSize(VIEWPORT);
  await pagadorRevision.goto(`/pagar/${cobroRevision}`);
  const progresoRevisionPagador = pagadorRevision.getByRole("region", { name: "Progreso del pago" });

  await pagadorRevision.getByRole("button", { name: "Simular pago con diferencia" }).click();
  await expect(progresoRevisionDueno).toContainText("En revisión", { timeout: 20_000 });
  await expect(progresoRevisionPagador).toContainText("En revisión", { timeout: 20_000 });
  await expect(progresoRevisionDueno).toContainText("No se liberó automáticamente");
  await expect(progresoRevisionPagador).toContainText("No se liberó automáticamente");
  await esperarSinDesborde(page);
  await esperarSinDesborde(pagadorRevision);
});

async function crearCobro(page: Page, concepto: string): Promise<void> {
  await page.goto("/panel/nuevo");
  await page.getByLabel("Concepto").fill(concepto);
  await page.getByLabel("Monto").fill("450");
  await page.getByRole("button", { name: "Crear cobro" }).click();
  await expect(page).toHaveURL(/\/panel\/cobros\/cob_/, { timeout: 20_000 });
  await expect(page.getByRole("region", { name: "Progreso del cobro" })).toBeVisible({ timeout: 20_000 });
}

async function esperarSinDesborde(page: Page): Promise<void> {
  await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(
    VIEWPORT.width + 1,
  );
}
