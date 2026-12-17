import { expect, test } from "@playwright/test";
import { RECEPTION, fakeCpf, login } from "./helpers";

test("recepção cadastra um paciente e abre a ficha dele", async ({ page }) => {
  const name = `Paciente E2E ${Date.now()}`;
  await login(page, RECEPTION);
  await page.goto("/pacientes/novo");
  await page.getByLabel("Nome completo").fill(name);
  await page.getByLabel("CPF").fill(fakeCpf());
  await page.getByLabel("Data de nascimento").fill("1990-05-20");
  await page.getByLabel("Sexo").selectOption("F");
  await page.getByRole("button", { name: /Cadastrar|Salvar/ }).click();
  await expect(page).toHaveURL(/\/pacientes\/[0-9a-f-]{36}$/);
  await expect(page.getByRole("heading", { name })).toBeVisible();
});

test("a busca de pacientes filtra enquanto se digita", async ({ page }) => {
  await login(page, RECEPTION);
  await page.goto("/pacientes");
  // O João aparece na lista inicial; só some depois que a busca é aplicada.
  await expect(page.getByRole("cell", { name: "João Batista (Demo)" })).toBeVisible();
  await page.getByLabel("Buscar paciente").fill("Ana Clara");
  await expect(page.getByRole("cell", { name: "João Batista (Demo)" })).toHaveCount(0);
  await expect(page.getByRole("cell", { name: "Ana Clara (Demo)" })).toBeVisible();
});
