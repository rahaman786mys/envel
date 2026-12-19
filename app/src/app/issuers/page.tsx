import Link from "next/link";
import { Card, Section, StatusPill } from "@/components/blocks";

const PARAMETERS = [
  {
    num: "Identity",
    title: "Launch name and token symbol",
    body: "Name the sale and the token it distributes. Both surface on the sale card, in the investor cockpit and on every Settlement Room receipt.",
  },
  {
    num: "Supply",
    title: "Sale supply and allocation blocks",
    body: "Set how much of the token goes on sale and how the supply is split into allocation blocks before a single bid is sealed.",
  },
  {
    num: "Pricing",
    title: "Reserve price",
    body: "The public floor. Bids below the reserve are filtered out on ciphertext, and no individual bid is ever decrypted to do it.",
  },
  {
    num: "Limits",
    title: "Wallet cap and required tier",
    body: "Cap what any single wallet can receive and, where the sale needs it, require a tier for participation. Both rules apply inside the FHE circuit.",
  },
  {
    num: "Timing",
    title: "Sale duration",
    body: "Open and close are fixed at deployment. A bid sealed after the close is rejected by the contract itself, not by a backend.",
  },
  {
    num: "Vesting",
    title: "Vesting start, cliff and duration",
    body: "Define delivery per allocation: when vesting starts, the cliff, and how long it runs. Claimable balances are computed encrypted at claim time.",
  },
];

const DASHBOARD: [string, string][] = [
  ["Sale status", "open · closed · settled"],
  ["Network", "BNB testnet 97"],
  ["Encrypted bid count", "count only"],
  ["Public reveal count", "revealed values"],
  ["Winner list", "not published (wallet activity is public)"],
  ["Reserve", "public floor"],
  ["Wallet cap", "public limit"],
  ["Vesting settings", "start · cliff · duration"],
  ["Clearing price", "after settlement"],
  ["Aggregate proceeds", "after settlement"],
  ["Claim count", "claims made"],
  ["Settlement Room", "each step is a transaction"],
];

export default function IssuersPage() {
  return (
    <>
      <Section
        headingLevel={1}
        kick="Issuers"
        title={<>Define the rules once. <span className="italic">Publish only what is fair.</span></>}
        lead="ENVEL runs a confidential token launch: investors seal price and quantity, the FHE engine ranks demand on ciphertext, and the contract enforces your reserve, wallet cap and vesting before anything settles."
      >
        <div className="flex">
          <Link className="pbtn pbtn--wax" href="/studio">Open Launch Studio</Link>
          <Link className="pbtn pbtn--line" href="/settlement">View Settlement Room</Link>
          <Link className="pbtn pbtn--ghost" href="/docs">Read docs</Link>
        </div>
        <p className="small mt-2">
          ENVEL is a testnet prototype with mock assets. Nothing here is an offering, solicitation or investment advice.
        </p>
      </Section>

      <Section
        kick="Launch parameters"
        title="What an issuer defines."
        lead="A sale is configured from these parameters. In this prototype the creation form is a prototype interface: parameters are fixed at deployment rather than edited live."
      >
        <div className="grid-3">
          {PARAMETERS.map((p) => (
            <Card key={p.title} num={p.num} title={p.title}>
              <p>{p.body}</p>
            </Card>
          ))}
        </div>
      </Section>

      <Section
        kick="Issuer dashboard"
        title="Watch the sale without reading the book."
        lead="The dashboard reports state anyone can verify on-chain. It never shows an individual bid, quantity, refund, allocation or vesting balance."
      >
        <Card dark num="Launch Studio · live view" title="Sale overview">
          <div className="grid-3 mt-2">
            {DASHBOARD.map(([k, v]) => (
              <div key={k}>
                <div className="mono-sm" style={{ color: "var(--char-muted)" }}>{k}</div>
                <div style={{ fontFamily: "var(--serif)", fontSize: 19, marginTop: 4 }}>{v}</div>
              </div>
            ))}
          </div>
          <div className="flex mt-3">
            <Link className="pbtn pbtn--gold pbtn--sm" href="/settlement">Open Settlement Room</Link>
            <StatusPill tone="pchip--gold">clearing price only after settlement</StatusPill>
          </div>
        </Card>
      </Section>

      <Section kick="Sealed by default" title="Aggregates out. Bidder data never.">
        <div className="grid-2">
          <Card num="Encrypted" title="Never shown on the dashboard">
            <ul className="small" style={{ margin: "10px 0 0", paddingLeft: 18, lineHeight: 1.9 }}>
              <li>Individual bids and quantities</li>
              <li>Refunds per wallet</li>
              <li>Allocations per wallet</li>
              <li>Vesting balances</li>
            </ul>
            <p className="small mt-2">
              The seller decrypts allocations for delivery only. Bid amounts stay closed even to the issuer.
            </p>
          </Card>
          <Card num="Public" title="Visible to everyone">
            <ul className="small" style={{ margin: "10px 0 0", paddingLeft: 18, lineHeight: 1.9 }}>
              <li>Sale parameters: reserve, wallet cap, timing, vesting</li>
              <li>Sealed bid count and wrap activity</li>
              <li>The clearing price after settlement</li>
              <li>Claim transactions and aggregate proceeds</li>
            </ul>
            <div className="flex mt-2">
              <StatusPill>confidential</StatusPill>
              <StatusPill tone="pchip--wax">not anonymous</StatusPill>
            </div>
          </Card>
        </div>
      </Section>

      <Section kick="Honesty" title="A prototype interface, not an offering.">
        <Card dark>
          <p>
            Launch Studio&apos;s creation form is a prototype interface: in this prototype the sale parameters are fixed at
            deployment. ENVEL runs on BNB testnet with mock assets, and nothing on this page is an offering, solicitation or
            investment advice.
          </p>
          <div className="flex mt-3">
            <Link className="pbtn pbtn--gold" href="/studio">Open Launch Studio</Link>
            <Link className="pbtn pbtn--line" style={{ color: "var(--char-text)", borderColor: "var(--char-rule)" }} href="/docs">
              Read docs
            </Link>
          </div>
        </Card>
      </Section>
    </>
  );
}
