import type { Metadata } from "next";
import "@/styles/theme.css";
import "@/styles/site.css";
import "@/styles/drama.css";
import "./globals.css";
import { Providers } from "@/components/Providers";

const BASE = process.env.NEXT_PUBLIC_BASE_PATH || "";

export const metadata: Metadata = {
  metadataBase: new URL("https://rahaman786mys.github.io"),
  title: "ENVEL — sealed-bid allocations",
  description:
    "Sealed-bid allocation auctions for token sales on BNB Chain, powered by Zama FHE. Private demand, public fairness. 5 bids in. 1 price out. Winners never named. Testnet prototype.",
  openGraph: {
    title: "ENVEL — sealed-bid allocations",
    description: "Only one number ever leaves the envelope. Testnet prototype, mock assets, no real value.",
    images: [`${BASE}/brand/envel-keyart-final.jpg`],
  },
  icons: { icon: `${BASE}/brand/envel-avatar-final.png` },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className="envel-bg">
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
