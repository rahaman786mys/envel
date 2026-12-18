import type { Metadata } from "next";
import "@/styles/theme.css";
import "./globals.css";
import { Providers } from "@/components/Providers";

export const metadata: Metadata = {
  title: "ENVEL — sealed-bid allocations",
  description:
    "Sealed-bid allocation auctions for token sales on BNB Chain, powered by Zama FHE. 5 bids in. 1 price out. Winners never named. Testnet prototype.",
  openGraph: {
    title: "ENVEL — sealed-bid allocations",
    description: "Only one number ever leaves the envelope. Testnet prototype, mock assets, no real value.",
    images: ["/brand/envel-keyart-final.jpg"],
  },
  icons: { icon: "/brand/envel-avatar-final.png" },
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
