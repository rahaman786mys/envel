import Link from "next/link";
import { Section } from "@/components/blocks";
import { ProofCards, PrivacyTable, Limitations, DemoPaths } from "@/components/sections";
import { AUCTION_ADDRESS } from "@/lib/config";
import { addressUrl, completedAuctions, formatUnits6 } from "@/lib/evidence";

export default function ProofPage() {
  const completed = completedAuctions();
  const v1 = completed.find((a) => a.version === "v1")!;
  const verified = completed.filter((a) => a.sourceVerification === "verified");
  const unverified = completed.filter((a) => a.sourceVerification !== "verified");

  return (
    <>
      <Section
        headingLevel={1}
        kick="Proof"
        title={<>Every claim has a <span className="italic">transaction.</span></>}
        lead={
          <>
            Each proof below belongs to exactly one deployment on BSC testnet 97. The deployment record is the source of
            truth. Live Judge Auction: <span className="mono">{AUCTION_ADDRESS}</span>
          </>
        }
      >
        <ProofCards />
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
                  <td>{d.reviewNotes?.proves ?? "UNKNOWN"}</td>
                  <td>{d.reviewNotes?.remainsPublic ?? "UNKNOWN"}</td>
                  <td>{d.reviewNotes?.remainsEncrypted ?? "UNKNOWN"}</td>
                  <td>{d.reviewNotes?.doesNotProve ?? "UNKNOWN"}</td>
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
              Verified on Sourcify (creation and runtime match, chain 97):{" "}
              {verified.map((v) => v.version).join(", ")}. Not yet verified: {unverified.map((u) => u.version).join(", ")}.
            </p>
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
