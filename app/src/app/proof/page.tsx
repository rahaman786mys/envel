import Link from "next/link";

const AUCTIONS = [
  {
    label: "Settled 5-bid demo (full lifecycle)",
    address: "0x9F6be7eEcB55Fe740744A72c190E3721BCF1ca39",
    clearing: "7.10 cUSDC",
    notes: "5 sealed bids · seller paid 3 × 7.10 · 2 losing bids sealed forever · winners never named",
    txs: [
      ["requestReveal", "0xa4738733e3878b037f2e5ed15964fe6f45d37c11ac1c656eff1e85825a4f33bd"],
      ["settle (KMS proof verified)", "0xa8f6a708e86b271ec58c2ac9cfb6c10160ba8774970f08b35c8233957435a81d"],
      ["sealed bid 12.40", "0xb6679644d298ae0b40390f7a28a37e669b55fa0514350dcd46dd0fbd31568b82"],
      ["sealed bid 9.80", "0x5ff72005de5ce3f63542a0bda64a79fa678f89a9d3cb9108bed449163d034388"],
      ["sealed bid 7.10", "0x27fbb79cef47e9eaaa0874f52a14430a365b023bbae9fdd82de6f81a9275a5db"],
      ["sealed bid 6.40", "0xc102140f1402971de06930c93d5290386ca291de542753932bd3117b48e761e1"],
      ["sealed bid 5.20", "0xcc483b67dc5f53062fbadad016bad975d25d0bd80a09194bc9f356a945243a6c"],
      ["claim winner (refund 5.30, alloc 1)", "0x7ebea45d69a9e8169bd75c1457cbbdbbf48819de09900e226d0f25a43395ad50"],
      ["claim winner (refund 2.70, alloc 1)", "0xaa83075b0a55532152f79673df1aacb39be827f00dbee0ed6029ef982ba27b26"],
      ["claim winner (refund 0, alloc 1)", "0x080439e172e39c3573794cef5986b8f20f3f2ce8decdb3a09a230f38b8fa4c0e"],
      ["claim loser (refund 6.40, alloc 0)", "0x6111d47f9cb8cefc468711a3bb0e2a4d1f4e7acd3f86a230abd523d1d5406252"],
      ["claim loser (refund 5.20, alloc 0)", "0xd69ac4050233fe97105969e169215300d1752becb005b526a6c16b7be7c5f730"],
    ],
  },
  {
    label: "v2 demo: encrypted quantity + FHE wallet cap",
    address: "0x987C2c4F70593ce0EDF4226Ac4Ef45b52b41f889",
    clearing: "6.00 cUSDC",
    notes: "3 sealed bids with encrypted quantities · wallet cap 25 · w1 asked 50 and received 25, w3 asked 20 received 20, w5 asked 10 received 10 · only b3 revealed",
    txs: [
      ["requestReveal", "0x2a88512d2c3baee8290dbe97f959f9ec795c9780b88ef0ad6e79d310529a9138"],
      ["settle (KMS proof verified)", "0xb21e11e7f87c7ca4a803341f5b618031851bd2df9a5fbd8c65f2b2bd19eb2ed0"],
      ["claim w1: cap applied, allocation 25", "0xb4b7e4b12d19411a038935855f8c0f998a67bd114296c47ad35374445c6fc914"],
      ["claim w3: refund 2.00, allocation 20", "0x030afbc5ae9f89c540bd5dd159a396744e7401bce4fb7d919a697ab942fddbcc"],
      ["claim w5: refund 4.00, allocation 10", "0x5cc315a0dc5c5cb7a6892e5230413f9d66b67eede92c6140e112a87c7bf41284"],
    ],
  },
  {
    label: "v3 demo: vesting + FHE wallet cap",
    address: "0xeE557Ac5eBb60D4e7c26097d202776D7080FB89E",
    clearing: "6.00 cUSDC",
    notes: "3 sealed bids with quantities · cap 25 · allocations 10 / 15 / 25 · vesting 120s cliff, 600s duration · after full vesting: w1 claimable 25 (fully claimed), w2 claimable 15 (fully claimed) · only b3 revealed",
    txs: [
      ["requestReveal", "0x395b0c0e47456ebb124b809a4c1f32da6a06830d2f225a7110fc7555d3bcecad"],
      ["settle (KMS proof verified)", "0xaa30daccf271d82b0c9e5c080a80e858baf1d51e6a5bf29c0fa8923e2f540706"],
      ["sealed bid w5 (10.00, qty 10)", "0xf0a513eb5a3a78a65978eb359c50da55d7f6ba66752e9a4b7a8b05e554632c5e"],
      ["sealed bid w2 (7.00, qty 15)", "0x512a01bd79ae3448f2194160873e3824ecc25e9a3bdaa17eec4e636fbfcf5e64"],
      ["sealed bid w1 (6.00, qty 50)", "0x7787e62d14b372017ca7ddbd2bf987d5efa1df287a4475829f504b7d0c4bdc27"],
      ["claim w1: allocation 25 (cap), refund 0", "0x17ded2f492dc7ad248da35531892394433425671ba3f52a5f828aa072fa0e88a"],
      ["claim w5: allocation 10, refund 4.00", "0xb9b3d8a7c91a6d124e23c32e27143653372d100c5c4dbac8aec70e8b3afdb644"],
      ["claim w2: allocation 15, refund 1.00", "0xc592be069c4c3ccb9ac09a6f62a8803b8b6333bc2436be4528167a2435cc4f28"],
      ["vested claim w1: claimable 25, fully claimed", "0xc651a52d3396660e07823a349f0900b6418434ae63cb6e6532fcfe8a1eeb53fc"],
      ["vested claim w2: claimable 15, fully claimed", "0xe180512c5729ebdf818200f3212357ea075b79de575aa4596e88a1bd2d131898"],
    ],
  },
  {
    label: "Judge Auction v3 (open, vesting enabled)",
    address: "0x29Cfd06d42a7eDF98100C3D2654202aa47245EBf",
    clearing: "not settled yet",
    notes: "reserve 1 cUSDC · wallet cap 100 tokens · closes Jan 18 2027 12:00 UTC · settles Jan 19 · confidential vesting 30 days from close · anyone can mint mock USDC, wrap and seal a bid",
    txs: [],
  },
  {
    label: "Judge Auction v2 (archived, superseded)",
    address: "0x6B72fEfD21E2Fa8ec78b0498956A12398be45851",
    clearing: "not settled yet",
    notes: "reserve 1 cUSDC · wallet cap 100 tokens · empty allowlist · closes Jan 18 2027 12:00 UTC · settles Jan 19 · encrypted quantity + encrypted bid per wallet",
    txs: [
      ["sealed quantity (w1)", "0xfb7e1957261ed3c7ed92784e76db1a29bd2b18d9a0d5890da8e07448c2a55b1e"],
      ["sealed bid (w1)", "0x72a9e95f14eac037332d6a19796c74da3da437d5072fbd1aa0088e9f0fad6790"],
      ["sealed quantity (w3)", "0x4d56a3c755db70d6edf12fad37b06873c255a57d2fbb863a7337451ac89d383c"],
      ["sealed bid (w3)", "0x030f315a857cddfb17187e58f80983e50a4a26a251dc37e435c72fc8635c3f0d"],
    ],
  },
  {
    label: "Judge Auction v1 (archived, superseded)",
    address: "0xa915F8afCC55dEA29bd3DC2A4ddac3D542BFB815",
    clearing: "not settled",
    notes: "first Judge Auction; superseded by v2 (encrypted quantity + FHE wallet cap)",
    txs: [
      ["sealed test bid 1.50", "0x4cfa74803d4898d2b0574c04a1f652824af3567f0e1a1a831edd6f3d50f7aec0"],
      ["sealed test bid 2.00", "0x0e84f56048dd02e23385bc8dde8de501f2e60a5df60561d4060d6a16c16de542"],
    ],
  },
  {
    label: "First live sealed bid",
    address: "0xc606dA46C84BDb4887044901e38dBDB6465de667",
    clearing: "n/a",
    notes: "first encrypted bid accepted by the real cUSDCMock on chain 97",
    txs: [["sealed bid", "0x923c05ceba647630f104194d86778be104de494ac42ac4221914590edf94556e"]],
  },
];

export default function ProofPage() {
  return (
    <main style={{ maxWidth: 1000, margin: "0 auto", padding: "40px 22px 90px" }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
        <div>
          <div className="envel-kicker">Proof</div>
          <h1 style={{ fontSize: 42, margin: "8px 0 0", letterSpacing: "-.03em" }}>Every claim is a transaction.</h1>
        </div>
        <Link href="/" className="envel-chip envel-chip--cyan">← auction</Link>
      </div>
      <p style={{ color: "var(--envel-muted)", marginTop: 12, maxWidth: 720 }}>
        BSC testnet 97 · mock assets · testnet prototype. Contract source also in the repository; the settled auction is verified on Sourcify.
      </p>

      {AUCTIONS.map((a) => (
        <section key={a.address} className="envel-card" style={{ marginTop: 22, padding: 22 }}>
          <div style={{ display: "flex", justifyContent: "space-between", gap: 12, flexWrap: "wrap" }}>
            <div>
              <h2 style={{ fontSize: 22, margin: 0 }}>{a.label}</h2>
              <div style={{ fontFamily: "var(--envel-font-mono)", fontSize: 12, color: "var(--envel-dim)", marginTop: 4 }}>{a.address}</div>
            </div>
            <span className="envel-chip envel-chip--amber">{a.clearing}</span>
          </div>
          <div style={{ fontSize: 13.5, color: "var(--envel-muted)", marginTop: 8 }}>{a.notes}</div>
          <div style={{ display: "flex", gap: 10, marginTop: 10, flexWrap: "wrap" }}>
            <a className="envel-chip" href={`https://testnet.bscscan.com/address/${a.address}`} target="_blank" rel="noreferrer">BscScan ↗</a>
            <Link className="envel-chip envel-chip--cyan" href={`/?a=${a.address}`}>open in app →</Link>
          </div>
          <div style={{ marginTop: 14, fontFamily: "var(--envel-font-mono)", fontSize: 12, lineHeight: 1.9 }}>
            {a.txs.map(([k, h]) => (
              <div key={h} style={{ display: "flex", justifyContent: "space-between", gap: 14, borderBottom: "1px solid var(--envel-line)", padding: "4px 0" }}>
                <span style={{ color: "var(--envel-muted)" }}>{k}</span>
                <a href={`https://testnet.bscscan.com/tx/${h}`} target="_blank" rel="noreferrer" style={{ color: "var(--envel-cyan)" }}>{h.slice(0, 14)}…{h.slice(-8)}</a>
              </div>
            ))}
          </div>
        </section>
      ))}

      <footer className="envel-footer-legal" style={{ marginTop: 30 }}>
        ENVEL is a research prototype on BSC testnet. No real tokens, funds, or value. Nothing here is an offer, solicitation, or investment advice. ENVEL is not a VASP/CASP or registered intermediary. Mock assets only.
      </footer>
    </main>
  );
}
