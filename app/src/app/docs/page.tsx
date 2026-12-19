import { Card, Kick } from "@/components/blocks";
import { CUSDC_ADDRESS, USDC_MOCK_ADDRESS, liveAuction } from "@/lib/evidence";
import { formatUtcDate } from "@/lib/format";

const NAV = [
  ["overview", "Overview"],
  ["quickstart", "Quickstart"],
  ["lifecycle", "Product lifecycle"],
  ["confidentiality", "Confidentiality"],
  ["architecture", "Architecture"],
  ["testing", "Testing"],
  ["limitations", "Honest limitations"],
  ["links", "Links"],
] as const;

const MATRIX = [
  ["Bid price", "Handle only", "Own bid", "Never", "All bids, if enabled"],
  ["Quantity", "Handle only", "Own", "Never", "If enabled"],
  ["Clearing price", "After settle (KMS-signed)", "Yes", "Yes", "Yes"],
  ["Allocation", "Encrypted", "Own after claim", "Allocation only (delivery)", "If enabled"],
  ["Refund", "Encrypted transfer", "Own after claim", "Never", "If enabled"],
  ["Vesting balance", "Encrypted", "Own only", "Never", "No"],
] as const;

const ADDRESSES = [
  ["cUSDCMock (ERC-7984)", CUSDC_ADDRESS],
  ["USDCMock (ERC-20)", USDC_MOCK_ADDRESS],
  ["Judge Auction v3", liveAuction().address],
] as const;

const LINKS = [
  ["GitHub", "Source, contracts, scripts and docs", "https://github.com/rahaman786mys/envel"],
  ["Live app", "The auction room, public view and My view", "https://rahaman786mys.github.io/envel/"],
  ["Proof", "Every claim as a BscScan transaction", "https://rahaman786mys.github.io/envel/proof/"],
  ["X", "@envel_xyz", "https://x.com/envel_xyz"],
] as const;

export default function DocsPage() {
  return (
    <main className="wrap sec">
      <div className="sec-head">
        <Kick>Docs</Kick>
        <h1 className="h-display h-2">ENVEL documentation</h1>
        <p className="lead">
          The mechanism, the confidentiality model, the contracts, the tests and the limits we will not paper over.
        </p>
      </div>

      <div className="docs">
        <nav className="docs-nav" aria-label="Documentation sections">
          {NAV.map(([id, label]) => (
            <a key={id} href={`#${id}`}>{label}</a>
          ))}
        </nav>

        <div>
          <section id="overview" className="doc-block">
            <h2>Overview</h2>
            <p>
              ENVEL is a sealed-bid allocation auction for token sales on BNB Chain, powered by Zama FHE. A seller
              offers three strategic allocation blocks to an allowlisted set of bidders. Each bidder seals one
              encrypted bid and one encrypted requested quantity; on-chain FHE ranks the encrypted top three and
              applies the wallet cap inside the ciphertext at claim. At close, only the clearing price, the
              third-highest bid (<code>b3</code>), becomes publicly decryptable. The contract does not publish a
              winner list: each claimer proves their own outcome inside FHE, receives an encrypted refund and
              allocation, and can then vest that allocation privately. Wallet activity remains public.
            </p>
            <p className="small">
              Private demand. Public fairness. 5 bids in. 1 price out. No winner list is published. Testnet
              prototype with mock assets.
            </p>
          </section>

          <section id="quickstart" className="doc-block">
            <h2>Quickstart</h2>
            <p className="small">
              Judge Auction v3 is open on BSC testnet 97 until{" "}
              {liveAuction().parameters.closeTime ? formatUtcDate(liveAuction().parameters.closeTime!) : "close"}. Anyone can mint mock USDC and
              seal a bid.
            </p>
            <ol>
              <li>Open the live app: <a href="https://rahaman786mys.github.io/envel/">rahaman786mys.github.io/envel</a>.</li>
              <li>Switch your wallet to BNB Smart Chain Testnet (chain ID 97) and keep a little tBNB for gas.</li>
              <li>Open Judge Auction v3 (<code>{liveAuction().address.slice(0, 6)}…{liveAuction().address.slice(-4)}</code>); the app points to it by default.</li>
              <li>Mint mock USDC: <code>USDCMock.mint(you, amount)</code> (public mint, 6 decimals).</li>
              <li>Approve and wrap the mock USDC into cUSDC, the ERC-7984 confidential wrapper.</li>
              <li>Seal a quantity: encrypt the allocation quantity you are requesting.</li>
              <li>Seal a price: encrypt your bid amount and send it through the confidential transfer.</li>
              <li>Submit the bid: the token moves the actual amount and the auction inserts it into the encrypted top-3.</li>
              <li>Inspect the proof (the BscScan transaction) and your private result: after settlement, decrypt only your own refund and allocation in My view.</li>
            </ol>
            <p className="small">
              Tip: wrap ahead in uniform chunks instead of wrapping the exact bid right before bidding; unwrapping a
              refund after claim reveals its amount.
            </p>
          </section>

          <section id="lifecycle" className="doc-block">
            <h2>Product lifecycle</h2>
            <p className="mono-sm">create → seal → compute → settle → claim → vest → prove</p>
            <table>
              <thead><tr><th>Step</th><th>What happens</th></tr></thead>
              <tbody>
                <tr><td>Create</td><td>Deploy an immutable auction: reserve, close time, allowlist and tiers, wallet cap, optional auditor, vesting schedule. No owner, admin, pause, proxy, withdraw or cancel.</td></tr>
                <tr><td>Seal</td><td>Each bidder commits an encrypted quantity and seals an encrypted bid through the cUSDC transfer-and-call. Two encrypted inputs, two wallet confirmations.</td></tr>
                <tr><td>Compute</td><td><code>FHE.gt</code> and <code>FHE.select</code> maintain the encrypted top-3 values and encrypted leader indices. Bids below reserve never enter; no value is decrypted during bidding.</td></tr>
                <tr><td>Settle</td><td>After close, anyone calls <code>requestReveal()</code> (only <code>b3</code> becomes publicly decryptable), then submits the KMS clear value and proof to <code>settle()</code>. <code>p = b3</code>; if <code>p &lt; reserve</code> the auction fails and every bidder is refunded, otherwise the seller is paid <code>3 × p</code>.</td></tr>
                <tr><td>Claim</td><td>Winner-blind <code>claim()</code>: FHE computes <code>won</code>, <code>pay</code>, <code>refund</code> and <code>allocation = won ? min(quantity, cap) : 0</code>. Every claimer gets an encrypted transfer; only they can read their own result.</td></tr>
                <tr><td>Vest</td><td>The encrypted allocation becomes a private vesting position. After a cliff, <code>claimVested()</code> computes <code>vested = allocation × elapsed / duration</code> and <code>claimable = max(vested − claimed, 0)</code>, repeatable until fully claimed.</td></tr>
                <tr><td>Prove</td><td>Every claim maps to a transaction. The proof page links the BscScan hashes for settlement, sealed bids and claims. Public after settle: the clearing price and bid count. The contract never publishes a winner list; wallet activity remains public.</td></tr>
              </tbody>
            </table>
          </section>

          <section id="confidentiality" className="doc-block">
            <h2>Confidentiality matrix</h2>
            <p className="small">
              Who can read what. Auditor access exists only if an independent auditor was configured at deployment;
              the seller can never be the auditor and never receives bid amounts.
            </p>
            <table>
              <thead><tr><th>Data</th><th>Public</th><th>Bidder</th><th>Seller</th><th>Auditor</th></tr></thead>
              <tbody>
                {MATRIX.map((row) => (
                  <tr key={row[0]}>
                    {row.map((cell, i) => <td key={i}>{cell}</td>)}
                  </tr>
                ))}
              </tbody>
            </table>
            <p className="small">
              Honest leaks: wallet address, bid timing and count, wrap and unwrap amounts, claim timing, and trust in
              the KMS threshold. Confidential, not anonymous; not a mixer.
            </p>
          </section>

          <section id="architecture" className="doc-block">
            <h2>Architecture</h2>
            <ul>
              <li><b>Auction contract</b> — Solidity 0.8.27 on FHEVM v0.14.9, immutable parameters, no admin surface. <code>contracts/src/EnvelAuction.sol</code>.</li>
              <li><b>Settlement currency</b> — cUSDCMock, an ERC-7984 wrapper of USDCMock on BSC testnet.</li>
              <li><b>App</b> — Next.js 15 + wagmi/viem + core <code>@zama-fhe/sdk</code> v3, static export to GitHub Pages. Public view and My view.</li>
              <li><b>Keeper scripts</b> — <code>scripts/settle.js</code> (requestReveal → public decrypt b3 → settle), <code>scripts/claim.js</code>, <code>scripts/spike.js</code> (encrypt + bid) and <code>scripts/enc_dump.js</code>.</li>
            </ul>
            <h3>BSC testnet (chain 97)</h3>
            <table>
              <thead><tr><th>Contract</th><th>Address</th></tr></thead>
              <tbody>
                {ADDRESSES.map(([name, address]) => (
                  <tr key={address}>
                    <td>{name}</td>
                    <td className="mono-sm">{address}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            <p className="small">
              The FHEVM coprocessor and the threshold KMS are trusted for FHE correctness and public decryption;{" "}
              <code>FHE.checkSignatures</code> binds the KMS proof to the stored handle and clear value.
            </p>
          </section>

          <section id="testing" className="doc-block">
            <h2>Testing</h2>
            <p>
              33 Foundry tests cover the lifecycle and economics, ties, double bids, seller bids, unfunded bids,
              failed auctions, emergency refunds, settle and claim guards, replay, allowlist and constructor guards,
              ACL boundaries, and the property that only <code>b3</code> is ever publicly decryptable.
            </p>
            <ul>
              <li><b>Differential fuzz</b> — across random bid sequences and uint64 edges, the encrypted top-3 and leader indices must equal the plaintext top-3 of the accepted bids and point at the right bidders.</li>
              <li><b>Invariants</b> — <code>b1 ≥ b2 ≥ b3</code>; escrow conservation (<code>Σ refunds + 3p = Σ bids</code>); below-reserve bids never alter slots; settle and claim ordering; no cross-bidder decryption.</li>
              <li><b>Fork debug</b> — replays an SDK-generated encrypted input against the real cUSDCMock on a chain-97 fork.</li>
              <li><b>HCU snapshot</b> (emulator only) — about 1.54M HCU for a full bid transaction (max handle ~828k) and about 1.2M HCU for a claim. These are emulator numbers: real HCU must be measured on BSC testnet with <code>lastHCU()</code> and checked against <code>ProtocolConfig</code> on chain 97.</li>
            </ul>
          </section>

          <section id="limitations" className="doc-block">
            <h2>Honest limitations</h2>
            <ul>
              <li><b>Confidential, not anonymous.</b> Wallet addresses, timing, bid count and wrap amounts are public. ENVEL is not a mixer and not untraceable.</li>
              <li><b>Testnet prototype.</b> Mock assets only, no real tokens or funds, not audited, not legal- or mainnet-ready. Nothing here is an offering.</li>
              <li><b>Not Vickrey.</b> <code>b3</code> is a stop-out uniform price: every winner pays the lowest winning bid. Unit-demand bidders can shade toward the expected cutoff; truth-telling is not claimed dominant. Ties are FIFO. Three fixed blocks.</li>
              <li><b>Trust in FHEVM and the KMS.</b> The coprocessor computes correctly and a threshold KMS signs the one public decryption; that committee&apos;s honesty is assumed.</li>
              <li><b>Public tiers.</b> The MVP allowlist and tiers are public and per address, not proof of personhood. Encrypted eligibility credentials are roadmap.</li>
            </ul>
          </section>

          <section id="links" className="doc-block">
            <h2>Links</h2>
            <div className="grid-2">
              {LINKS.map(([title, desc, href]) => (
                <Card key={title} title={title}>
                  <p>{desc}</p>
                  <div className="flex mt-2">
                    <a className="pbtn pbtn--ghost pbtn--sm" href={href} target="_blank" rel="noreferrer">
                      Open ↗
                    </a>
                  </div>
                </Card>
              ))}
            </div>
          </section>
        </div>
      </div>
    </main>
  );
}
