import Link from "next/link";
import { Section } from "@/components/blocks";
import { Limitations, CtaBand } from "@/components/sections";
import {
  AuctionComparison,
  GlassVaultPreview,
  LiveAuctionTrial,
  PrivacyRoleExplorer,
  SealedMarketHero,
} from "@/components/experience";
import {
  FLAGSHIP_COMPLETED_AUCTION_ID,
  addressUrl,
  byId,
  formatUnits6,
  liveAuction,
  txUrl,
} from "@/lib/evidence";
import { formatSchedule, formatUtcDate, parseDurationSeconds } from "@/lib/format";

export default function Home() {
  const live = liveAuction();
  const flagship = byId(FLAGSHIP_COMPLETED_AUCTION_ID)!;
  const bids = flagship.transactions.filter((t) => t.label.startsWith("sealed bid")).length;
  const price = formatUnits6(flagship.settlement.clearingPriceRaw) ?? "6.00";
  const flagshipClose = flagship.parameters.closeTime ? formatUtcDate(flagship.parameters.closeTime) : "recorded on chain";
  const judgeReserve = formatUnits6(live.parameters.reservePriceRaw) ?? "1.00";
  const judgeClose = live.parameters.closeTime ? formatUtcDate(live.parameters.closeTime) : "18 Jan 2027, 12:00 UTC";
  const flagshipVerified = flagship.sourceVerification === "verified";
  const liveVerified = live.sourceVerification === "verified";

  return (
    <>
      {/* 1 · Hero */}
      <div className="wrap">
        <section className="r5-hero-wrap" aria-label="ENVEL introduction">
          <SealedMarketHero />
        </section>
      </div>

      {/* 2 · Interactive transparent vs confidential comparison */}
      <section className="sec r5-sec" id="comparison">
        <div className="wrap">
          <AuctionComparison />
        </div>
      </section>

      {/* 3 · Glass Vault preview */}
      <section className="sec r5-sec r5-sec--dark" id="glass-vault">
        <div className="wrap">
          <GlassVaultPreview />
        </div>
      </section>

      {/* 4 · Completed evidence + current auction */}
      <Section
        id="evidence"
        kick="Evidence"
        title={<>A completed settlement. <span className="italic">An open auction.</span></>}
        lead="Two different records from the same protocol. The flagship settlement below is historical; the Judge Auction is live on BSC testnet 97 and closes after the hackathon deadline."
      >
        <div className="r5-evidence-grid">
          <article className="r5-ev-card r5-ev-card--flagship">
            <div className="r5-ev-top">
              <span className="r5-eyebrow">Completed · flagship record</span>
              <span className="r5-pill r5-pill--settled">Settled</span>
            </div>
            <h3 className="r5-ev-title">{flagship.title}</h3>
            <p className="r5-ev-desc">{flagship.description}</p>
            <div className="r5-ev-figures">
              <div>
                <span>Clearing price</span>
                <b className="r5-tnum">{price} <small>cUSDC</small></b>
              </div>
              <div>
                <span>Sealed bids</span>
                <b className="r5-tnum">{bids}</b>
              </div>
              <div>
                <span>Closing time</span>
                <b className="r5-tnum r5-ev-date">{flagshipClose}</b>
              </div>
            </div>
            <div className="r5-ev-meta">
              <span>Version {flagship.version.toUpperCase()}</span>
              <span>BNB Smart Chain Testnet · chain {flagship.chainId}</span>
              <span>Source verification: {flagshipVerified ? "Sourcify ✓ (creation + runtime)" : "not yet verified on Sourcify"}</span>
              <span>KMS settle proof: transaction recorded</span>
            </div>
            <div className="r5-ev-actions">
              <Link className="pbtn pbtn--ink r5-btn" href="/settlement">
                Open settlement record
              </Link>
              <Link className="pbtn pbtn--ghost r5-btn" href={`/passport/?a=${flagship.address}`}>
                View Passport
              </Link>
              {flagship.settlement.settleTx && (
                <a className="r5-textlink" href={txUrl(flagship.settlement.settleTx)} target="_blank" rel="noreferrer">
                  Settle tx ↗
                </a>
              )}
            </div>
            <p className="r5-ev-note">
              Public evidence only: contract, timing, bid count and the clearing price. Bid values, quantities,
              allocations, refunds and vesting balances stay encrypted. No winner list is published.
            </p>
          </article>

          <article className="r5-ev-card r5-ev-card--live">
            <div className="r5-ev-top">
              <span className="r5-eyebrow">Current auction · live</span>
              <span className="r5-pill r5-pill--live">Open</span>
            </div>
            <h3 className="r5-ev-title">Judge Auction · LUMEN GENESIS</h3>
            <p className="r5-ev-desc">{live.description}</p>
            <div className="r5-ev-figures">
              <div>
                <span>Reserve / wallet cap</span>
                <b className="r5-tnum">{judgeReserve} <small>cUSDC</small> / {live.parameters.walletCap ?? "100"} <small>tokens</small></b>
              </div>
              <div>
                <span>Vesting</span>
                <b className="r5-tnum">{formatSchedule(parseDurationSeconds(live.parameters.vesting?.cliff), parseDurationSeconds(live.parameters.vesting?.duration))}</b>
              </div>
              <div>
                <span>Closing time</span>
                <b className="r5-tnum r5-ev-date">{judgeClose}</b>
              </div>
            </div>
            <div className="r5-ev-meta">
              <span>Version {live.version.toUpperCase()}</span>
              <span>BNB Smart Chain Testnet · chain {live.chainId}</span>
              <span>Source verification: {liveVerified ? "Sourcify ✓ (creation + runtime)" : "not yet verified on Sourcify"}</span>
              <span>Settlement: not yet — settles after close</span>
            </div>
            <div className="r5-ev-contract">
              <span>Contract</span>
              <code>{live.address}</code>
            </div>
            <div className="r5-ev-actions">
              <Link className="pbtn pbtn--wax r5-btn" href={`/app/?a=${live.address}`}>
                Enter Investor Cockpit
              </Link>
              <a className="r5-textlink" href={addressUrl(live.address)} target="_blank" rel="noreferrer">
                View contract ↗
              </a>
            </div>
            <p className="r5-ev-note">
              Confidential, not anonymous: this auction is open to the public; its clearing price becomes publicly
              decryptable at reveal and is finalized at settlement. It is not a completed event at the time of writing.
            </p>
          </article>
        </div>
        <LiveAuctionTrial />
      </Section>

      {/* 5 · Confidentiality role explorer */}
      <Section
        id="roles"
        kick="Who sees what"
        title={<>One encrypted book. <span className="italic">Four points of view.</span></>}
        lead="The same on-chain permissions shown from each role's side. Only access the contract ACL actually implements is listed; optional auditor access is not enabled by default."
      >
        <PrivacyRoleExplorer />
      </Section>

      {/* 6 · Product suite */}
      <Section
        id="products"
        kick="Product suite"
        title="Five surfaces, one encrypted auction."
        lead="Every surface reads the same deployment record. Prototype interfaces are labeled as such; none of them custody funds or create a contract on their own."
      >
        <div className="r5-products">
          <Link className="r5-prod" href="/studio">
            <span className="r5-prod-n">01</span>
            <b>Launch Studio</b>
            <em>Issuer dashboard, lifecycle, configuration preview</em>
            <p>Issuers review status and public aggregates. The deployment form is a labeled prototype, not connected.</p>
            <span className="r5-prod-go">Open Launch Studio →</span>
          </Link>
          <Link className="r5-prod" href="/platform">
            <span className="r5-prod-n">02</span>
            <b>Confidential Sale Engine</b>
            <em>Encrypted inputs · FHE ranking · selective reveal</em>
            <p>Encrypted price and quantity, reserve filtering, wallet cap, winner-blind allocation, refunds and vesting.</p>
            <span className="r5-prod-go">How it computes →</span>
          </Link>
          <Link className="r5-prod" href="/app">
            <span className="r5-prod-n">03</span>
            <b>Investor Cockpit</b>
            <em>Seal a bid · decrypt only your own outcome</em>
            <p>Connect a testnet wallet, wrap mock cUSDC and seal quantity and price. Works in read-only mode without a wallet.</p>
            <span className="r5-prod-go">Open Investor Cockpit →</span>
          </Link>
          <Link className="r5-prod" href="/settlement">
            <span className="r5-prod-n">04</span>
            <b>Settlement Room</b>
            <em>Reveal · KMS proof · claims · vesting</em>
            <p>Selected-auction summary, public timeline, privacy table and receipts tied to transaction hashes.</p>
            <span className="r5-prod-go">Inspect Settlement Room →</span>
          </Link>
          <Link className="r5-prod" href="/passport">
            <span className="r5-prod-n">05</span>
            <b>Proof Passport</b>
            <em>One-page public evidence · PNG and print</em>
            <p>A settlement passport for any documented record, defaulting to the flagship completed auction.</p>
            <span className="r5-prod-go">Open a Passport →</span>
          </Link>
        </div>
      </Section>

      {/* 7 · Honest limits + final CTA */}
      <Section
        id="limits"
        kick="Honest limits"
        title={<>What ENVEL <span className="italic">does not hide.</span></>}
        lead="Confidentiality here has a precise meaning and clear boundaries. Read them before trusting any number on this site."
      >
        <Limitations />
        <div className="mt-4">
          <CtaBand />
        </div>
      </Section>
    </>
  );
}
