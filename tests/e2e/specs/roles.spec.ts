import { expect, test } from "@playwright/test";
import { DOCTOR, RECEPTION, login } from "./helpers";

test("recepção não vê os itens de administração no menu", async ({ page }) => {
  await login(page, RECEPTION);
  await expect(page.getByRole("link", { name: "Auditoria" })).toHaveCount(0);
  await expect(page.getByRole("link", { name: "Usuários" })).toHaveCount(0);
});

test("recepção que abre a auditoria pelo endereço volta ao início", async ({ page }) => {
  await login(page, RECEPTION);
  await page.goto("/auditoria");
  await expect(page).toHaveURL(/\/$/);
});

test("médica que abre a gestão de usuários pelo endereço volta ao início", async ({ page }) => {
  await login(page, DOCTOR);
  await page.goto("/usuarios");
  await expect(page).toHaveURL(/\/$/);
});
