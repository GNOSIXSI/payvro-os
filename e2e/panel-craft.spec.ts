import { expect, test } from "@playwright/test";
import { entrarAlPanel } from "./entrar-panel";

test("guía, tema, borrado de sesión y cierre de sesión", async ({ page }) => {
  test.setTimeout(90_000);
  await page.setViewportSize({ width: 1280, height: 900 });
  await entrarAlPanel(page);

  const cuenta = page.getByRole("button", { name: /^PAYVRO · / });
  await expect(page.getByRole("complementary").getByRole("link", { name: "Ajustes", exact: true })).toHaveCount(0);

  const barra = page.getByRole("complementary");
  const logo = barra.getByRole("link", { name: "PAYVRO", exact: true });
  const contraer = barra.getByRole("button", { name: "Contraer menú" });
  await expect(contraer).toBeVisible();
  expect((await contraer.boundingBox())!.x).toBeGreaterThan((await logo.boundingBox())!.x);
  await contraer.click();
  const expandir = barra.getByRole("button", { name: "Expandir menú" });
  expect((await expandir.boundingBox())!.y).toBeLessThan((await logo.boundingBox())!.y);
  await expect(barra).toHaveCSS("overflow-x", "hidden");
  await cuenta.click();
  const menu = page.getByRole("menu", { name: "Cuenta" });
  await expect(menu).toBeInViewport({ ratio: 1 });
  await page.keyboard.press("Escape");
  await expandir.click();
  await cuenta.click();
  await expect(menu).toBeVisible();
  await expect(menu.getByRole("menuitem", { name: "Ajustes" })).toBeVisible();
  await expect(menu.getByRole("menuitem", { name: "Cerrar sesión" })).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(menu).toHaveCount(0);

  await cuenta.click();
  await page.getByRole("heading", { name: "Resumen de hoy" }).click();
  await expect(menu).toHaveCount(0);

  await cuenta.click();
  await menu.getByRole("menuitem", { name: "Tema Claro / Oscuro" }).click();
  await expect.poll(() => page.evaluate(() => localStorage.getItem("payvro_tema"))).toBe("oscuro");
  await expect.poll(() => page.evaluate(() => document.documentElement.classList.contains("dark"))).toBe(true);
  await menu.getByRole("menuitem", { name: "Tema Claro / Oscuro" }).click();
  await expect.poll(() => page.evaluate(() => localStorage.getItem("payvro_tema"))).toBe("claro");
  await expect.poll(() => page.evaluate(() => document.documentElement.classList.contains("dark"))).toBe(false);

  await menu.getByRole("menuitem", { name: "Guía rápida" }).click();
  const guia = page.getByRole("dialog", { name: "Guía rápida" });
  await expect(guia.getByRole("heading", { name: "Revisa el resumen" })).toBeVisible();
  await expect(guia.getByRole("button", { name: "Omitir" })).toBeVisible();
  await guia.getByRole("button", { name: "Siguiente" }).click();
  await expect(guia.getByRole("heading", { name: "Crea un cobro CoDi" })).toBeVisible();
  await expect(guia.getByText("$0.01")).toBeVisible();
  await expect(guia.getByText("40 caracteres")).toBeVisible();
  await guia.getByRole("button", { name: "Siguiente" }).click();
  await expect(guia.getByRole("heading", { name: "Pregunta al Agente" })).toBeVisible();
  await guia.getByRole("button", { name: "Listo" }).click();
  await expect(guia).toHaveCount(0);
  await expect.poll(() => page.evaluate(() => localStorage.getItem("payvro_onboarding_v1"))).toBe("listo");

  await cuenta.click();
  await menu.getByRole("menuitem", { name: "Guía rápida" }).click();
  await expect(guia.getByRole("heading", { name: "Revisa el resumen" })).toBeVisible();
  await guia.getByRole("button", { name: "Omitir" }).click();
  await expect(guia).toHaveCount(0);
  await expect.poll(() => page.evaluate(() => localStorage.getItem("payvro_onboarding_v1"))).toBe("omitido");

  await page.getByRole("complementary").getByRole("link", { name: "Agente", exact: true }).click();
  await expect(page).toHaveURL(/\/panel\/asistente$/);
  await page.getByRole("button", { name: "+ Nueva" }).click();
  await page.getByRole("button", { name: /Sesiones \(/ }).click();
  const drawer = page.getByRole("complementary", { name: "Sesiones del Agente" });
  await expect(drawer).toBeVisible();
  await drawer.getByRole("button", { name: "Eliminar sesión Nueva sesión" }).first().click();
  await expect(drawer.getByText("¿Seguro que quieres eliminarla? No podrás consultarla otra vez.")).toBeVisible();
  await drawer.getByRole("button", { name: "Cancelar" }).click();
  await expect(drawer.getByText("¿Seguro que quieres eliminarla? No podrás consultarla otra vez.")).toHaveCount(0);
  await drawer.getByRole("button", { name: "Eliminar sesión Nueva sesión" }).first().click();
  await drawer.getByRole("button", { name: "Eliminar", exact: true }).click();
  await expect(drawer.getByText("¿Seguro que quieres eliminarla? No podrás consultarla otra vez.")).toHaveCount(0);

  await drawer.getByRole("button", { name: "Cerrar" }).click();
  await cuenta.click();
  await page.getByRole("menuitem", { name: "Cerrar sesión" }).click();
  await expect(page).toHaveURL(/\/$/);
  await expect(page.getByText("Cobra y libera, sin comprobantes.")).toBeVisible();
});
