import { defineConfig, devices } from "@playwright/test";

// Testes de ponta a ponta: exigem a aplicação inteira no ar (Postgres, API e web) e os usuários de demonstração
// (python -m app.cli seed-demo). Endereço do frontend em E2E_BASE_URL (padrão: http://localhost:3000).
const chromiumPath = process.env.PLAYWRIGHT_CHROMIUM_PATH; // opcional: usar um Chrome já instalado

export default defineConfig({
  testDir: "./specs",
  fullyParallel: false,
  workers: 1, // os testes compartilham o mesmo banco
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? [["list"], ["html", { open: "never" }]] : "list",
  use: {
    baseURL: process.env.E2E_BASE_URL ?? "http://localhost:3000",
    locale: "pt-BR",
    trace: "retain-on-failure",
  },
  projects: [
    {
      name: "chromium",
      use: { ...devices["Desktop Chrome"], launchOptions: chromiumPath ? { executablePath: chromiumPath } : {} },
    },
  ],
});
