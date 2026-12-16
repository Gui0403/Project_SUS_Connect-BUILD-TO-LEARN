"use client";

import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { useState, type ReactNode } from "react";

// Cache dos dados do servidor no navegador. Criado uma vez por aba (useState), não a cada render.
export function Providers({ children }: { children: ReactNode }) {
    const [client] = useState(
        () => new QueryClient({ defaultOptions: { queries: { staleTime: 30_000, refetchOnWindowFocus: false } } }),
    );
    return <QueryClientProvider client={client}>{children}</QueryClientProvider>;
}
