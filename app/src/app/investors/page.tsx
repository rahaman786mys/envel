import Link from "next/link";
import { Card, Section, StatusPill } from "@/components/blocks";

const STEPS = [
  {
    num: "Step 01",
    title: "Prepare funds",
    body: "Mint mock USDC on BNB testnet, then wrap it into the confidential token the sale accepts. Both are public transactions.",
  },
  {
    num: "Step 02",
    title: "Seal quantity",
    body: "Encrypt how many tokens you are bidding for. Your wallet signs an input proof; the contract verifies it before accepting the handle.",
  },
  {
    num: "Step 03",
    title: "Seal price",
    body: "Encrypt your price per token as a second input, with its own proof and its own confirmation.",
  },
  {
    num: "Step 04",
    title: "Confirm sealed bid",
    body: "Once both inputs are verified, the bid is registered against the sale. You get a receipt; the contents stay yours.",
  },
];

const RESULTS: [string, string, boolean][] = [
  ["Sale status", "public", true],
  ["Clearing price", "public after settlement", true],
  ["Your bid", "decrypt with your wallet", false],
  ["Your quantity", "decrypt with your wallet", false],
  ["Your allocation", "decrypt with your wallet", false],
  ["Your refund", "decrypt with your wallet", false],
  ["Your vesting", "decrypt with your wallet", false],
  ["Claimable", "decrypt with your wallet", false],
];

export default function InvestorsPage() {
  return (
    <>
      <Section
        headingLevel={1}
        kick="Investors"
        title={<>Seal once. <span className="italic">Learn only your own outcome.</span></>}
        lead="In a sealed-bid sale your price and quantity go in encrypted, the book is ranked on ciphertext, and only the clearing price comes out. You decrypt the rest of your own result."
      >
        <div className="flex">
          <Link className="pbtn pbtn--wax" href="/app">Open Investor Cockpit</Link>
          <Link className="pbtn pbtn--line" href="/app">Try the Judge Auction</Link>
          <Link className="pbtn pbtn--ghost" href="/proof">Inspect the proof</Link>
        </div>
        <p className="small mt-2">BNB testnet 97 · mock assets · a testnet prototype, no real value.</p>
      </Section>

      <Section
        kick="The seal flow"
        title="Four steps, two encrypted inputs."
        lead="Each step is a separate transaction you can inspect. Nothing enters the book until the contract has verified it."
      >
        <div className="grid-2">
          {STEPS.map((s) => (
            <Card key={s.title} num={s.num} title={s.title}>
              <p>{s.body}</p>
            </Card>
          ))}
        </div>
        <div className="pcard mt-3">
          <div className="num">Why two transactions</div>
          <h3>Price and quantity are sealed separately.</h3>
          <p>
            Each encrypted input must be verified against the receiving contract. Two inputs mean two proofs and two
            confirmations: you always know which one was accepted, and the contract never mixes an unverified handle into
            the book.
          </p>
        </div>
      </Section>

      <Section
        kick="After settlement"
        title="A private result panel."
        lead="Sale status and clearing price are public. Everything about your own bid is decryptable only by your wallet."
      >
        <Card dark num="Investor Cockpit · result" title="Your sealed bid">
          <div className="grid-2 mt-2">
            {RESULTS.map(([k, v, isPublic]) => (
              <div key={k} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 12, borderBottom: "1px solid var(--char-rule)", padding: "9px 0" }}>
                <span className="mono-sm" style={{ color: "var(--char-muted)" }}>{k}</span>
                <StatusPill tone={isPublic ? "pchip--gold" : "pchip--teal"}>{v}</StatusPill>
              </div>
            ))}
          </div>
        </Card>
      </Section>

      <Section kick="Claim and vest" title="Claim once. Vest on schedule.">
        <div className="grid-3">
          <Card num="Claim" title="One call, computed blind">
            <p>
              After settlement, call claim once. The contract computes your allocation, refund and vesting on ciphertext;
              the transaction looks the same whether you won or lost.
            </p>
          </Card>
          <Card num="Vest" title="Cliff, then unlock">
            <p>
              Vesting starts at the configured time, honors the cliff and unlocks over the duration. Claimable amounts stay
              encrypted until you decrypt them.
            </p>
          </Card>
          <Card num="Verify" title="Every step is a transaction">
            <p>
              Each claim can be audited on-chain. The Settlement Room lists what became public and what never will.
            </p>
          </Card>
        </div>
      </Section>

      <Section
        kick="Privacy boundaries"
        title={<>Confidential, <span className="italic">not anonymous.</span></>}
        lead="ENVEL hides the contents of the book, not the existence of participants."
      >
        <div className="grid-2">
          <Card num="Public" title="Anyone can see">
            <ul className="small" style={{ margin: "10px 0 0", paddingLeft: 18, lineHeight: 1.9 }}>
              <li>Wallet addresses and transaction timing</li>
              <li>The sealed bid count</li>
              <li>Wrap activity into the confidential token</li>
              <li>The clearing price after settlement</li>
            </ul>
          </Card>
          <Card num="Private" title="Only you can decrypt">
            <ul className="small" style={{ margin: "10px 0 0", paddingLeft: 18, lineHeight: 1.9 }}>
              <li>Your bid price and quantity</li>
              <li>Your allocation and refund</li>
              <li>Your vesting balance and claimable amount</li>
            </ul>
            <div className="flex mt-2">
              <StatusPill>confidential</StatusPill>
              <StatusPill tone="pchip--wax">not anonymous</StatusPill>
            </div>
          </Card>
        </div>
      </Section>
    </>
  );
}
