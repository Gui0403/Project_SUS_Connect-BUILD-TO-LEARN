import { NO_STORE_SOURCE } from "./lib/security-policy.mjs";

/** @type {import('next').NextConfig} */
const nextConfig = {
  // Telas com dado de paciente não podem ficar em cache de navegador nem de proxy.
  async headers() {
    return [{ source: NO_STORE_SOURCE, headers: [{ key: "Cache-Control", value: "no-store" }] }];
  },
  experimental: {
    // Server Actions aceitam 1 MB por padrão. O upload de exame vai até 10 MB (limite da API).
    serverActions: { bodySizeLimit: "12mb" },
  },
};
export default nextConfig;
