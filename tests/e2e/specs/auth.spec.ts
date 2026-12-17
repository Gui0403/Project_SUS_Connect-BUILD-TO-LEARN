import { expect, test } from "@playwright/test";
import { DOCTOR, login } from "./helpers";

test("sem sessão, uma tela interna manda para o login", async ({ page }) => {
  await page.goto("/pacientes");
  await expect(page).toHaveURL(/\/login\?next=%2Fpacientes/);
});

test("credenciais erradas mostram aviso", async ({ page }) => {
  await page.goto("/login");
  await page.getByLabel("E-mail").fill("ninguem@susconnect.local");
  await page.getByLabel("Senha").fill("Senha-Errada-123");
  await page.getByRole("button", { name: "Entrar" }).click();
  await expect(page.getByText("E-mail ou senha incorretos.")).toBeVisible();
});

test("médica entra e vê o menu de pacientes", async ({ page }) => {
  await login(page, DOCTOR);
  await expect(page.getByRole("link", { name: "Pacientes" }).first()).toBeVisible();
});

test("sair encerra a sessão", async ({ page }) => {
  await login(page, DOCTOR);
  await page.getByRole("button", { name: "Sair" }).first().click();
  await expect(page).toHaveURL(/\/login/);
  await page.goto("/pacientes");
  await expect(page).toHaveURL(/\/login/);
});
