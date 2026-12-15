/** @type {import('next').NextConfig} */
const nextConfig = {
  experimental: {
    // Server Actions aceitam 1 MB por padrão. O upload de exame vai até 10 MB (limite da API).
    serverActions: { bodySizeLimit: "12mb" },
  },
};
export default nextConfig;
