"use client";

import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { WagmiProvider, createConfig, http } from "wagmi";
import { injected } from "wagmi/connectors";
import { BSC_TESTNET } from "@/lib/config";
import { useState, type ReactNode } from "react";

export const wagmiConfig = createConfig({
  chains: [BSC_TESTNET],
  connectors: [injected()],
  transports: { [BSC_TESTNET.id]: http(BSC_TESTNET.rpcUrls.default.http[0]) },
  ssr: true,
});

export function Providers({ children }: { children: ReactNode }) {
  const [queryClient] = useState(() => new QueryClient());
  return (
    <WagmiProvider config={wagmiConfig}>
      <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
    </WagmiProvider>
  );
}
