import { AuctionRoom } from "@/components/AuctionRoom";

export default function Home() {
  return (
    <main style={{ maxWidth: 1120, margin: "0 auto", padding: "40px 22px 90px" }}>
      <header style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 16, flexWrap: "wrap" }}>
        <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
          <img src="/brand/envel-avatar-final.png" alt="ENVEL" width={54} height={54} style={{ borderRadius: "50%", border: "1px solid rgba(255,178,36,.4)" }} />
          <div>
            <div style={{ fontSize: 26, fontWeight: 900, letterSpacing: "-.02em" }}>ENVEL</div>
            <div style={{ fontFamily: "var(--envel-font-mono)", fontSize: 11, letterSpacing: ".18em", color: "var(--envel-dim)", textTransform: "uppercase" }}>Sealed-bid allocations · BNB testnet</div>
          </div>
        </div>
        <div style={{ display: "flex", gap: 8 }}>
          <span className="envel-chip envel-chip--amber">5 bids in · 1 price out</span>
          <span className="envel-chip envel-chip--cyan">winners never named</span>
        </div>
      </header>

      <section style={{ margin: "44px 0 26px" }}>
        <h1 style={{ fontSize: 58, lineHeight: 1.02, letterSpacing: "-.035em", margin: 0, maxWidth: 900 }}>
          Only one number ever <span className="envel-heading-gradient">leaves the envelope.</span>
        </h1>
        <p style={{ marginTop: 14, fontSize: 17, lineHeight: 1.5, color: "var(--envel-muted)", maxWidth: 760 }}>
          Sealed-bid allocation auctions for token sales on BNB Chain, powered by Zama FHE. Three allocation blocks, one encrypted bid per allowlisted wallet, FHE ranks the top three on-chain. At close only the clearing price decrypts. Winners are never named.
        </p>
      </section>

      <AuctionRoom />

      <footer className="envel-footer-legal" style={{ marginTop: 30, maxWidth: 900 }}>
        ENVEL is a research prototype on BSC testnet. No real tokens, funds, or value. Nothing here is an offer, solicitation, or investment advice. ENVEL is not a VASP/CASP or registered intermediary. Mock assets only.
        {" "}Not anonymous: bidder address, timing, bid count and the clearing price are public. See the confidentiality matrix in the repository.
      </footer>
    </main>
  );
}
