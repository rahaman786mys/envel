import Link from "next/link";
import { Section } from "@/components/blocks";
import { ProofCards, PrivacyTable, Limitations } from "@/components/sections";
import { AUCTION_ADDRESS } from "@/lib/config";

const DIMENSIONS = [
  {
    ver: "v1",
    addr: "0x9F6be7eEcB55Fe740744A72c190E3721BCF1ca39",
    proves: "Only b3 was made publicly decryptable; the KMS proof verified on-chain; 2 losing bids remained sealed; winner names were never published.",
    public: "Bidder addresses, timing, bid count, wrap activity, clearing price (7.10 cUSDC).",
    encrypted: "Bid amounts, top-3 values, leader indices, winner identity, refunds, allocations.",
    not: "That winners cannot be inferred from claim timing, or that bidders are anonymous.",
  },
  {
    ver: "v2",
    addr: "0x987C2c4F70593ce0EDF4226Ac4Ef45b52b41f889",
    proves: "Allocation = min(quantity, cap) computed in FHE: a 50-token request received 25, while 20 and 10 requests received 20 and 10.",
    public: "Same public fields as v1 plus the public wallet cap.",
    encrypted: "Quantities, bids, allocations, refunds.",
    not: "That each address is a distinct person (the allowlist is per address).",
  },
  {
    ver: "v3",
    addr: "0xeE557Ac5eBb60D4e7c26097d202776D7080FB89E",
    proves: "Vested and claimable amounts were computed in FHE over the encrypted allocation; repeated private claims stopped at fullyClaimed; the seller never saw vesting balances.",
    public: "Vesting schedule (start, cliff, duration), clearing price (6.00 cUSDC).",
    encrypted: "Vested, claimed and claimable amounts per bidder.",
    not: "That tokens were delivered on-chain: vesting is an encrypted internal ledger in this MVP.",
  },
];

export default function ProofPage() {
  return (
    <>
      <Section
        kick="Proof"
        title={<>Every claim has a <span className="italic">transaction.</span></>}
        lead={
          <>
            Three deployed versions on BSC testnet 97. The repository deployment record is the source of truth for
            addresses and hashes. Live Judge Auction v3: <span className="mono">{AUCTION_ADDRESS}</span>
          </>
        }
      >
        <ProofCards />
      </Section>

      <Section kick="What each proof establishes" title="Proves, public, encrypted, not proved.">
        <div className="ptable">
          <table>
            <thead>
              <tr><th>Version</th><th>What this proves</th><th>What remains public</th><th>What remains encrypted</th><th>What this does not prove</th></tr>
            </thead>
            <tbody>
              {DIMENSIONS.map((d) => (
                <tr key={d.ver}>
                  <td>
                    <b className="mono">{d.ver}</b>
                    <div className="mono-sm" style={{ color: "var(--ink-3)", marginTop: 4 }}>{d.addr.slice(0, 10)}…{d.addr.slice(-6)}</div>
                  </td>
                  <td>{d.proves}</td>
                  <td>{d.public}</td>
                  <td>{d.encrypted}</td>
                  <td>{d.not}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Section>

      <Section kick="Accounting" title="The numbers reconcile." lead="From the v1 settlement: every ciphertext amount is consistent with the public clearing price.">
        <div className="receipt2">
          <div className="rk">Accounting result · v1</div>
          <div className="rrow"><span>Sum of sealed bids (test wallets)</span><b>40.90 cUSDC</b></div>
          <div className="rrow"><span>Seller proceeds = 3 × 7.10</span><b>21.30 cUSDC</b></div>
          <div className="rrow"><span>Encrypted refunds (winners 5.30 + 2.70 + 0; losers 6.40 + 5.20)</span><b>19.60 cUSDC</b></div>
          <div className="rrow"><span>Reconciliation</span><b>21.30 + 19.60 = 40.90 ✓</b></div>
        </div>
      </Section>

      <Section kick="Verification" title="Source, tests and records.">
        <div className="grid-3">
          <div className="pcard">
            <h3>Source verification</h3>
            <p>The v1 auction was verified on Sourcify (creation and runtime match, chain 97). All source code is in the repository.</p>
            <a className="pbtn pbtn--ghost pbtn--sm mt-2" href="https://github.com/rahaman786mys/envel/tree/main/contracts/src" target="_blank" rel="noreferrer">View source</a>
          </div>
          <div className="pcard">
            <h3>Test summary</h3>
            <p className="mono-sm">33 Foundry tests passing · differential fuzz vs plaintext reference · ACL denial suite · HCU snapshot (real HCU must be measured on-chain).</p>
          </div>
          <div className="pcard">
            <h3>Deployment record</h3>
            <p>Addresses, transaction hashes, claim outcomes and vesting claims live in one file.</p>
            <a className="pbtn pbtn--ghost pbtn--sm mt-2" href="https://github.com/rahaman786mys/envel/blob/main/contracts/deployments/97.json" target="_blank" rel="noreferrer">deployments/97.json</a>
          </div>
        </div>
      </Section>

      <Section kick="Confidentiality matrix" title="Who can decrypt what.">
        <PrivacyTable />
      </Section>

      <Section kick="Honesty" title="What ENVEL does not hide.">
        <Limitations />
        <div className="flex mt-3">
          <Link className="pbtn pbtn--wax" href="/settlement">Open Settlement Room</Link>
          <Link className="pbtn pbtn--line" href="/app">Try the Judge Auction</Link>
        </div>
      </Section>
    </>
  );
}
