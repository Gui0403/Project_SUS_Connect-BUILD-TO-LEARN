import { expect, type Page } from "@playwright/test";

// Usuários criados por `python -m app.cli seed-demo`. Dados fictícios.
export const DOCTOR = { email: "medica@susconnect.local", password: "Demo-Senha-12345" };
export const RECEPTION = { email: "recepcao@susconnect.local", password: "Demo-Senha-12345" };

export async function login(page: Page, user: { email: string; password: string }): Promise<void> {
  await page.goto("/login");
  await page.getByLabel("E-mail").fill(user.email);
  await page.getByLabel("Senha").fill(user.password);
  await page.getByRole("button", { name: "Entrar" }).click();
  await expect(page).toHaveURL(/\/$/);
}

/** CPF fictício e válido (dígitos verificadores corretos), diferente a cada execução. */
export function fakeCpf(): string {
  const digits = Array.from({ length: 9 }, () => Math.floor(Math.random() * 10));
  if (new Set(digits).size === 1) digits[0] = (digits[0] + 1) % 10;
  for (const length of [9, 10]) {
    const sum = digits.slice(0, length).reduce((acc, digit, index) => acc + digit * (length + 1 - index), 0);
    const rest = (sum * 10) % 11;
    digits.push(rest === 10 ? 0 : rest);
  }
  return digits.join("");
}
