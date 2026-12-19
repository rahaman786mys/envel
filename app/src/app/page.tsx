import Link from "next/link";
import { Kick, Section } from "@/components/blocks";
import { LaunchConsole, Comparison, Lifecycle, EngineFlow, ProofCards, Limitations, CtaBand } from "@/components/sections";
import { addressUrl, formatUnits6, liveAuction } from "@/lib/evidence";
import { formatUtcDate } from "@/lib/format";

export default function Home() {
  const live = liveAuction();
  const reserve = formatUnits6(live.parameters.reservePriceRaw);
  const closeDate = live.parameters.closeTime ? formatUtcDate(live.parameters.closeTime) : undefined;
  return (
    <>
      <div className="wrap">
        <section className="phero">
          <div>
            <Kick>Confidential capital formation · BNB Chain</Kick>
            <h1 className="h-display h-1">
              Private capital formation
              <br />
              <span className="italic gold-text">for public blockchains.</span>
            </h1>
            <p className="lead">
              ENVEL lets issuers discover demand, enforce allocation rules, settle transparently, and vest tokens
              without publishing individual investor behavior.
            </p>
            <div className="phero-cta">
              <Link className="pbtn pbtn--wax" href="/judge">Experience ENVEL (90 s, no wallet)</Link>
              <Link className="pbtn pbtn--line" href="/proof">Verify a settlement</Link>
            </div>
            <p className="phero-meta">BNB testnet 97 · mock assets · confidential, not anonymous</p>
          </div>
          <div>
            <LaunchConsole />
          </div>
        </section>
      </div>

      <Section
        kick="The problem"
        title={<>Public blockchains expose <span className="italic">private strategy.</span></>}
        lead="A public bid book lets competitors copy you, whales get watched, and one leaked screenshot anchors the next negotiation. Commit–reveal only moves the leak: every bid becomes public before settlement."
      >
        <Comparison />
      </Section>

      <Section
        kick="One protocol, four private surfaces"
        title="Issuer tooling, investor tooling, settlement."
        lead="Launch Studio, the Confidential Sale Engine, the Investor Cockpit and the Settlement Room are different views of the same encrypted auction."
      >
        <div className="grid-4">
          <div className="pcard">
            <div className="num">Surface 01</div>
            <h3>Launch Studio</h3>
            <p>Issuers define rules and watch the sale: status, sealed bid count, reserve, wallet cap, vesting, clearing price. Never bidder data.</p>
            <div className="flex mt-2"><Link className="pbtn pbtn--ink pbtn--sm" href="/studio">Open studio</Link></div>
          </div>
          <div className="pcard">
            <div className="num">Surface 02</div>
            <h3>Confidential Sale Engine</h3>
            <p>The FHE core: encrypted price and quantity, ranking, reserve filtering, wallet caps, winner-blind allocation, refunds, vesting.</p>
            <div className="flex mt-2"><Link className="pbtn pbtn--ink pbtn--sm" href="/platform">How it computes</Link></div>
          </div>
          <div className="pcard">
            <div className="num">Surface 03</div>
            <h3>Investor Cockpit</h3>
            <p>Connect, wrap mock funds, seal quantity and price, then decrypt only your own allocation, refund and vesting.</p>
            <div className="flex mt-2"><Link className="pbtn pbtn--ink pbtn--sm" href="/app">Enter the cockpit</Link></div>
          </div>
          <div className="pcard">
            <div className="num">Surface 04</div>
            <h3>Settlement Room</h3>
            <p>Every claim is a transaction: reveal, KMS proof, settlement, claims, vesting, with a full privacy table.</p>
            <div className="flex mt-2"><Link className="pbtn pbtn--ink pbtn--sm" href="/settlement">Inspect receipts</Link></div>
          </div>
        </div>
      </Section>

      <Section kick="Lifecycle" title="From launch rules to a settlement receipt." lead="Seven steps, one sealed book.">
        <Lifecycle />
      </Section>

      <Section
        kick="Live Judge Launch"
        title="LUMEN GENESIS"
        lead="The real Judge Auction v3 on BNB testnet 97. Read the live status in the room; the address is the source of truth."
      >
        <div className="pcard dark">
          <div className="flex between">
            <div>
              <div className="envel-kicker" style={{ color: "var(--gold-2)" }}>Confidential token launch · Judge Auction v3</div>
              <h3 style={{ fontSize: 32, marginTop: 8 }}>LUMEN GENESIS</h3>
              <div className="mono-sm" style={{ color: "var(--char-muted)", overflowWrap: "anywhere" }}>{live.address}</div>
            </div>
            <div className="flex">
              <span className="pchip pchip--gold">BNB testnet 97</span>
              <span className="pchip pchip--green">{closeDate ? `Open until ${closeDate.split(",")[0]}` : "Open"}</span>
            </div>
          </div>
          <div className="grid-4 mt-3">
            <div><div className="mono-sm" style={{ color: "var(--char-muted)" }}>RESERVE</div><div className="big-num" style={{ color: "var(--gold-2)" }}>{reserve ?? "…"}</div><div className="mono-sm" style={{ color: "var(--char-muted)" }}>cUSDC</div></div>
            <div><div className="mono-sm" style={{ color: "var(--char-muted)" }}>WALLET CAP</div><div className="big-num" style={{ color: "var(--gold-2)" }}>{live.parameters.walletCap ?? "…"}</div><div className="mono-sm" style={{ color: "var(--char-muted)" }}>tokens</div></div>
            <div><div className="mono-sm" style={{ color: "var(--char-muted)" }}>VESTING</div><div className="big-num" style={{ color: "var(--gold-2)" }}>{live.parameters.vesting?.duration ?? "…"}</div><div className="mono-sm" style={{ color: "var(--char-muted)" }}>from close</div></div>
            <div><div className="mono-sm" style={{ color: "var(--char-muted)" }}>WINNER LIST</div><div className="big-num" style={{ color: "var(--gold-2)" }}>Not published</div><div className="mono-sm" style={{ color: "var(--char-muted)" }}>wallet activity is public</div></div>
          </div>
          <div className="flex mt-3">
            <Link className="pbtn pbtn--gold" href="/app">Enter live launch</Link>
            <a className="pbtn pbtn--line" style={{ color: "var(--char-text)", borderColor: "var(--char-rule)" }} href={addressUrl(live.address)} target="_blank" rel="noreferrer">View contract</a>
            <Link className="pbtn pbtn--line" style={{ color: "var(--char-text)", borderColor: "var(--char-rule)" }} href="/proof">View proof</Link>
            <Link className="pbtn pbtn--line" style={{ color: "var(--char-text)", borderColor: "var(--char-rule)" }} href="/docs">Read demo guide</Link>
          </div>
        </div>
      </Section>

      <Section kick="FHE privacy engine" title="Encrypted inputs in. One verified number out." lead="FHE computes on ciphertext: the ranking, the cap, the allocation, the refund and the vesting never require decrypting a bidder.">
        <EngineFlow />
      </Section>

      <Section kick="Proof progression" title="v1 price discovery. v2 caps. v3 vesting." lead="Each version is deployed on BSC testnet and backed by transactions. The repo deployment file is the source of truth.">
        <ProofCards />
      </Section>

      <Section kick="For issuers" title="Discover demand without publishing it." lead="Define the rules once, then watch only what is legitimately public.">
        <div className="grid-3">
          <div className="pcard"><div className="num">Rule</div><h3>Reserve and cap</h3><p>A public reserve and wallet cap are enforced on encrypted values. You never see an individual bid to enforce them.</p></div>
          <div className="pcard"><div className="num">Settlement</div><h3>One number, verified</h3><p>Only b3 becomes public; the KMS proof is checked on-chain and proceeds are paid automatically.</p></div>
          <div className="pcard"><div className="num">Delivery</div><h3>Allocation-only access</h3><p>You privately decrypt winning allocations for delivery. Bid amounts and vesting balances stay closed to you.</p></div>
        </div>
        <div className="flex mt-3"><Link className="pbtn pbtn--wax" href="/issuers">Issuer overview</Link><Link className="pbtn pbtn--line" href="/studio">Launch Studio</Link></div>
      </Section>

      <Section kick="For investors" title="Your strategy stays yours." lead="Seal once, then learn only your own outcome.">
        <div className="grid-3">
          <div className="pcard"><div className="num">Before</div><h3>Seal quantity, then price</h3><p>Two encrypted inputs, two confirmations, because each proof is bound to the contract that verifies it.</p></div>
          <div className="pcard"><div className="num">After</div><h3>Claim blind</h3><p>The same call and events for everyone. Only your wallet decrypts whether you won.</p></div>
          <div className="pcard"><div className="num">Later</div><h3>Vest privately</h3><p>Claimable amounts are computed and stored encrypted. No public schedule of your balance.</p></div>
        </div>
        <div className="flex mt-3"><Link className="pbtn pbtn--wax" href="/investors">Investor overview</Link><Link className="pbtn pbtn--line" href="/app">Open cockpit</Link></div>
      </Section>

      <Section kick="Honesty" title="What ENVEL does not hide.">
        <Limitations />
      </Section>

      <Section>
        <CtaBand />
      </Section>
    </>
  );
}
