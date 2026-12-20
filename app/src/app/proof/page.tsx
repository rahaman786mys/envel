import Link from "next/link";
import { Section } from "@/components/blocks";
import { SealedEnvelope } from "@/components/SealedEnvelope";
import { ProofCards, PrivacyTable, Limitations, DemoPaths } from "@/components/sections";
import { AUCTION_ADDRESS } from "@/lib/config";
import {
  FLAGSHIP_COMPLETED_AUCTION_ID,
  addressUrl,
  byId,
  completedAuctions,
  formatUnits6,
  txUrl,
} from "@/lib/evidence";
import { formatSchedule, formatUtcDate, parseDurationSeconds } from "@/lib/format";

export default function ProofPage() {
  const completed = completedAuctions();
  const v1 = completed.find((a) => a.version === "v1")!;
  const flagship = byId(FLAGSHIP_COMPLETED_AUCTION_ID)!;
  const flagPrice = formatUnits6(flagship.settlement.clearingPriceRaw) ?? "Not recorded";
  const flagBids = flagship.transactions.filter((t) => t.label.startsWith("sealed bid")).length;
  const flagClose = flagship.parameters.closeTime ? formatUtcDate(flagship.parameters.closeTime) : "Not recorded";
  const verified = completed.filter((a) => a.sourceVerification === "verified");
  const unverified = completed.filter((a) => a.sourceVerification !== "verified");
  const flagshipVerified = flagship.sourceVerification === "verified";
  const vesting = flagship.parameters.vesting;

  return (
    <>
      <Section
        headingLevel={1}
        kick="Proof"
        title={<>Verify the outcome. <span className="italic">Not the bids.</span></>}
        lead="Each record below belongs to exactly one deployment on BNB Smart Chain testnet 97. The deployment record is the source of truth: addresses, parameters, transaction hashes and public outcomes."
      >
        <article className="r5-proof-feature" aria-label="Flagship completed settlement">
          <div className="r5-proof-feature-copy">
            <div className="r5-proof-flag">
              <span className="pchip pchip--gold">Completed flagship · {flagship.version.toUpperCase()}</span>
              <span className="pchip pchip--green">Settled · KMS proof verified</span>
            </div>
            <div className="r5-eyebrow">The headline settlement</div>
            <h2 className="r5-proof-title">{flagship.title}</h2>
            <p className="r5-proof-desc">{flagship.description}</p>
            <dl className="r5-proof-facts">
              <div><dt>Version</dt><dd>{flagship.version.toUpperCase()}</dd></div>
              <div><dt>Public bid count</dt><dd className="r5-tnum">{flagBids} sealed bids</dd></div>
              <div><dt>Network</dt><dd>{flagship.network} · chain {flagship.chainId}</dd></div>
              <div><dt>Settlement status</dt><dd>Settled — settle() verified the KMS proof on chain</dd></div>
              <div><dt>Closing time</dt><dd>{flagClose}</dd></div>
              <div><dt>Source verification</dt><dd>{flagshipVerified ? "Sourcify verified (creation + runtime match, chain 97)" : "Not yet verified on Sourcify"} — separate from the KMS proof</dd></div>
            </dl>
            <div className="r5-proof-actions">
              <Link className="pbtn pbtn--ink r5-btn" href={`/passport/?a=${flagship.address}`}>
                Open Passport
              </Link>
              <Link className="pbtn pbtn--line r5-btn" href={`/settlement/?a=${flagship.address}`}>
                Verify settlement
              </Link>
              {flagship.settlement.settleTx && (
                <a className="r5-textlink" href={txUrl(flagship.settlement.settleTx)} target="_blank" rel="noreferrer">
                  settle tx ↗
                </a>
              )}
            </div>
          </div>
          <div className="r5-proof-feature-side">
            <div className="r5-proof-pricebox">
              <div className="r5-proof-price-k">Public clearing price · the only bid-derived value made publicly decryptable</div>
              <div className="r5-proof-price r5-tnum">
                {flagPrice}
                <small>cUSDC</small>
              </div>
              <div className="r5-proof-sub">
                {flagship.address.slice(0, 10)}…{flagship.address.slice(-6)} ·{" "}
                <a href={addressUrl(flagship.address)} target="_blank" rel="noreferrer">BscScan ↗</a>
              </div>
            </div>
            <div className="r5-proof-env" aria-hidden="true">
              <SealedEnvelope tone="charcoal" size={176} />
            </div>
            {vesting && (
              <div className="r5-proof-vest">
                <span>Vesting schedule</span>
                <b>
                  {vesting.start} · {formatSchedule(parseDurationSeconds(vesting.cliff), parseDurationSeconds(vesting.duration))}
                </b>
              </div>
            )}
            <p className="r5-proof-caveat">
              Public evidence only. Individual bid prices, quantities, allocations, refunds and vesting balances stay
              encrypted; no winner list is published, while wallet activity remains public.
            </p>
          </div>
        </article>

        <div className="r5-proof-evolve">
          <div className="sec-head r5-proof-evolve-head">
            <div className="r5-eyebrow">Version evolution</div>
            <h2 className="h-display h-3">Three deployments, three capability sets.</h2>
            <p>
              Each completed auction is a separate contract with its own address and evidence. v1 proves sealed price
              discovery; v2 adds encrypted quantity and the wallet cap; v3 adds confidential vesting. They are never merged
              into one record.
            </p>
          </div>
          <ProofCards />
        </div>

        <div className="mt-4">
          <DemoPaths />
        </div>
      </Section>

      <Section kick="What each proof establishes" title="What each proof establishes">
        <div className="ptable">
          <table>
            <thead>
              <tr><th>Deployment</th><th>What this proves</th><th>What remains public</th><th>What remains encrypted</th><th>What this does not prove</th></tr>
            </thead>
            <tbody>
              {completed.map((d) => (
                <tr key={d.id}>
                  <td>
                    <b className="mono">{d.version}</b>
                    <div className="mono-sm" style={{ color: "var(--ink-3)", marginTop: 4 }}>{d.address.slice(0, 10)}…{d.address.slice(-6)}</div>
                  </td>
                  <td>{d.reviewNotes?.proves ?? "Not recorded"}</td>
                  <td>{d.reviewNotes?.remainsPublic ?? "Not recorded"}</td>
                  <td>{d.reviewNotes?.remainsEncrypted ?? "Not recorded"}</td>
                  <td>{d.reviewNotes?.doesNotProve ?? "Not recorded"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Section>

      <Section kick="Accounting" title="Reconciliation of the disclosed test fixture." lead="These figures come from the team's own disclosed test wallets, not from protocol output. They are shown because they reconcile the public clearing price.">
        <details className="fixture">
          <summary>Owner-disclosed test fixture (reconciliation) — not protocol output</summary>
          <div className="receipt2" style={{ marginTop: 14 }}>
            <div className="rk">Accounting result · {v1.version} · {v1.address.slice(0, 10)}…</div>
            <div className="rrow"><span>Sum of sealed bids (test wallets)</span><b>40.90 cUSDC</b></div>
            <div className="rrow"><span>Seller proceeds = 3 × {formatUnits6(v1.settlement.clearingPriceRaw)}</span><b>21.30 cUSDC</b></div>
            <div className="rrow"><span>Encrypted refunds (winners 5.30 + 2.70 + 0; losers 6.40 + 5.20)</span><b>19.60 cUSDC</b></div>
            <div className="rrow"><span>Reconciliation</span><b>21.30 + 19.60 = 40.90 ✓</b></div>
          </div>
          <p className="small" style={{ marginTop: 10 }}>
            Why shown: to demonstrate that the escrow, the seller proceeds and the encrypted refunds are internally
            consistent. Why collapsed: these individual amounts were disclosed by the owner for demonstration and are
            not values the protocol publishes. They are excluded from the Judge Mode, Glass Vault, Passport and film.
          </p>
        </details>
      </Section>

      <Section kick="Verification" title="Source, tests and records.">
        <div className="grid-3">
          <div className="pcard">
            <h3>Source verification</h3>
            <p>
              {verified.length > 0 && (
                <>
                  Verified on Sourcify (creation and runtime match, chain 97):{" "}
                  {verified.map((v) => v.version).join(", ")}.
                </>
              )}
              {unverified.length > 0 && (
                <>
                  {" "}Not yet verified: {unverified.map((u) => u.version).join(", ")}.
                </>
              )}
            </p>
            {flagshipVerified && (
              <a
                className="pbtn pbtn--ghost pbtn--sm mt-2"
                href={`https://sourcify.dev/#/lookup/${flagship.address}`}
                target="_blank"
                rel="noreferrer"
              >
                Flagship Sourcify match ↗
              </a>
            )}
            <a className="pbtn pbtn--ghost pbtn--sm mt-2" href="https://github.com/rahaman786mys/envel/tree/main/contracts/src" target="_blank" rel="noreferrer">View source</a>
          </div>
          <div className="pcard">
            <h3>Test summary</h3>
            <p className="mono-sm">
              33 Foundry tests passing · differential fuzz vs plaintext reference · ACL denial suite · HCU snapshot
              (real HCU must be measured on-chain).
            </p>
          </div>
          <div className="pcard">
            <h3>Deployment record</h3>
            <p>Addresses, transaction hashes, claim outcomes and vesting claims live in one file.</p>
            <a className="pbtn pbtn--ghost pbtn--sm mt-2" href="https://github.com/rahaman786mys/envel/blob/main/contracts/deployments/97.json" target="_blank" rel="noreferrer">deployments/97.json</a>
          </div>
        </div>
        <p className="small mt-3">
          Source verification (Sourcify) is separate from the KMS settlement proof: Sourcify checks the source matches
          the deployed bytecode; the KMS proof checks a decrypted value is authentic.
        </p>
      </Section>

      <Section kick="Confidentiality matrix" title="Who can decrypt what.">
        <PrivacyTable />
      </Section>

      <Section kick="Honesty" title="What ENVEL does not hide.">
        <Limitations />
        <div className="flex mt-3">
          <Link className="pbtn pbtn--wax" href="/settlement">Open Settlement Room</Link>
          <Link className="pbtn pbtn--line" href="/app">Try the Judge Auction</Link>
          <a className="pbtn pbtn--line" href={addressUrl(AUCTION_ADDRESS)} target="_blank" rel="noreferrer">Judge contract</a>
        </div>
      </Section>
    </>
  );
}
