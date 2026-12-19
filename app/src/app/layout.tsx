import type { Metadata } from "next";
import "@/styles/paper.css";
import "@/styles/r5.css";
import "@/styles/r5-vault-judge.css";
import "@/styles/r5-product.css";
import "@/styles/r5-proof.css";
import "@/styles/r5-shared.css";
import "./globals.css";
import { Providers } from "@/components/Providers";
import { Nav } from "@/components/Nav";
import { Footer } from "@/components/Footer";

const BASE = process.env.NEXT_PUBLIC_BASE_PATH || "";

export const metadata: Metadata = {
  metadataBase: new URL("https://rahaman786mys.github.io"),
  title: "ENVEL — confidential capital formation",
  description:
    "ENVEL is a confidential token-launch protocol for BNB Chain powered by Zama FHE. Private demand. Public fairness. Testnet prototype.",
  openGraph: {
    title: "ENVEL — confidential capital formation",
    description: "Private demand. Public fairness. Sealed bids, FHE-computed allocations, one public clearing price.",
    images: [`${BASE}/brand/envel-keyart-final.jpg`],
  },
  icons: { icon: `${BASE}/brand/envel-avatar-final.png` },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>
        <Providers>
          <a className="skip-link" href="#main">Skip to content</a>
          <Nav />
          <div id="main">{children}</div>
          <Footer />
        </Providers>
      </body>
    </html>
  );
}
