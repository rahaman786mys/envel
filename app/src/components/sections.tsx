import Link from "next/link";
import { Card, Kick } from "./blocks";

/* ---------------- launch console (hero visual) ---------------- */
export function LaunchConsole() {
  return (
    <div className="console">
      <div className="console-top">
        <span>ENVEL / LIVE LAUNCH</span>
        <b>GUIDED VISUALIZATION</b>
      </div>
      <div style={{ display: "flex", alignItems: "center", gap: 14, marginTop: 10 }}>
        <div className="console-stamp" style={{ position: "static", width: 46, height: 46, fontSize: 22, transform: "rotate(-8deg)" }}>
          <span>E</span>
        </div>
        <div>
          <div className="console-title" style={{ margin: 0 }}>LUMEN GENESIS</div>
          <div className="console-sub">Confidential token launch · BNB testnet 97</div>
        </div>
      </div>
      <div className="console-rows">
        <div className="console-row"><span>Sale status</span><b className="gold">SETTLED (DEMO)</b></div>
        <div className="console-row"><span>Network</span><b>BNB TESTNET 97</b></div>
        <div className="console-row"><span>Encrypted bids</span><b className="teal">5 SEALED</b></div>
        <div className="console-row"><span>Public reveals</span><b className="gold">1 NUMBER</b></div>
        <div className="console-row"><span>Winner names</span><b>0</b></div>
        <div className="console-row"><span>FHE verification</span><b className="green">VERIFIED</b></div>
        <div className="console-row"><span>Vesting</span><b className="green">ACTIVE</b></div>
        <div className="console-row"><span>Clearing price</span><b className="gold">7.10 cUSDC</b></div>
      </div>
      <div className="console-foot">
        <span>illustrative console · live values in the room</span>
        <span>seal 001</span>
      </div>
    </div>
  );
}

/* ---------------- public vs envel ---------------- */
export function Comparison() {
  const pub = ["Bid visible", "Quantity visible", "Wallet behavior visible", "Whale behavior visible", "Allocation visible", "Strategy can be copied"];
  const env = ["Bid encrypted", "Quantity encrypted", "Allocation private", "Refund private", "Vesting private", "Settlement verified"];
  return (
    <div className="compare">
      <div className="compare-col">
        <div className="compare-label">Public launch</div>
        <h3>The book is open</h3>
        <ul>
          {pub.map((x) => <li key={x}><i>×</i>{x}</li>)}
        </ul>
      </div>
      <div className="compare-col">
        <div className="compare-label">ENVEL</div>
        <h3>The book is sealed</h3>
        <ul>
          {env.map((x) => <li key={x}><i>✓</i>{x}</li>)}
        </ul>
      </div>
    </div>
  );
}

/* ---------------- lifecycle ---------------- */
export function Lifecycle() {
  const steps = [
    ["01", "Create", "Issuer publishes sale rules."],
    ["02", "Seal", "Investor encrypts bid and quantity."],
    ["03", "Compute", "FHE ranks demand and enforces caps."],
    ["04", "Settle", "Only the clearing price is revealed."],
    ["05", "Claim", "Investor privately receives allocation and refund."],
    ["06", "Vest", "Allocation unlocks over time privately."],
    ["07", "Prove", "Anyone verifies the settlement receipt."],
  ];
  return (
    <ol className="life">
      {steps.map(([n, t, d]) => (
        <li key={n}>
          <div className="n">{n}</div>
          <h3>{t}</h3>
          <p>{d}</p>
        </li>
      ))}
    </ol>
  );
}

/* ---------------- FHE engine flow ---------------- */
export function EngineFlow() {
  return (
    <div className="engine">
      <div className="engine-col">
        <h3>Encrypted inputs</h3>
        <div className="engine-item"><b>encrypted bid price</b></div>
        <div className="engine-item"><b>encrypted quantity</b></div>
        <div className="engine-item">input proofs verified</div>
        <div className="engine-item">one bid per wallet</div>
        <div className="engine-item">allowlist + tier gate</div>
      </div>
      <div className="engine-col mid">
        <h3>ENVEL FHE engine</h3>
        <div className="engine-item">FHE.gt · encrypted top-3</div>
        <div className="engine-item">FHE.select · encrypted leader indices</div>
        <div className="engine-item">reserve filtering (slots start at R−1)</div>
        <div className="engine-item">wallet cap: min(quantity, cap)</div>
        <div className="engine-item">winner: eq(index, l1|l2|l3)</div>
        <div className="engine-item">vested = allocation × elapsed / duration</div>
        <div className="engine-item">constant circuit · no branch · no oracle</div>
      </div>
      <div className="engine-col">
        <h3>Outputs</h3>
        <div className="engine-item"><b>private allocation</b></div>
        <div className="engine-item"><b>private refund</b></div>
        <div className="engine-item"><b>private vesting</b></div>
        <div className="engine-item"><b>public clearing price</b></div>
        <div className="engine-item"><b>public settlement receipt</b></div>
      </div>
    </div>
  );
}

/* ---------------- proof progression ---------------- */
export function ProofCards() {
  const cards = [
    {
      ver: "V1",
      title: "Confidential price discovery",
      addr: "0x9F6be7eEcB55Fe740744A72c190E3721BCF1ca39",
      items: ["Only b3 publicly revealed", "KMS proof verified on-chain", "Winner names not published", "Losing bids remain sealed"],
      proof: "5 sealed bids, clearing 7.10 cUSDC, seller paid 21.30, 2 losing bids sealed forever, 0 winner addresses.",
    },
    {
      ver: "V2",
      title: "Private quantity and caps",
      addr: "0x987C2c4F70593ce0EDF4226Ac4Ef45b52b41f889",
      items: ["Requested quantity encrypted", "Wallet cap applied inside FHE", "Example: requested 50, allocated 25", "Actual deployed proof data"],
      proof: "w1 asked 50 and received 25 (cap), w3 20, w5 10; clearing 6.00 cUSDC; only b3 revealed.",
    },
    {
      ver: "V3",
      title: "Confidential vesting",
      addr: "0xeE557Ac5eBb60D4e7c26097d202776D7080FB89E",
      items: ["Encrypted allocation", "Encrypted claimed amount", "Private claimable calculation", "Repeatable vesting claims"],
      proof: "w1 allocation 25 → claimable 25 fully claimed; w2 15 fully claimed; seller never saw vesting balances.",
    },
  ];
  return (
    <div className="proof-grid">
      {cards.map((c) => (
        <div className="proof-card" key={c.ver}>
          <div className="ver"><b>{c.ver}</b><span className="pchip pchip--gold">BSC testnet 97</span></div>
          <h3>{c.title}</h3>
          <div className="addr">{c.addr}</div>
          <ul>{c.items.map((i) => <li key={i}>{i}</li>)}</ul>
          <p className="small" style={{ marginTop: 12 }}>{c.proof}</p>
          <div className="btns">
            <Link className="pbtn pbtn--ink pbtn--sm" href="/proof">View proof</Link>
            <a className="pbtn pbtn--ghost pbtn--sm" href={`https://testnet.bscscan.com/address/${c.addr}`} target="_blank" rel="noreferrer">Transactions</a>
            <a className="pbtn pbtn--ghost pbtn--sm" href="https://github.com/rahaman786mys/envel/tree/main/contracts/src" target="_blank" rel="noreferrer">Source</a>
          </div>
        </div>
      ))}
    </div>
  );
}

/* ---------------- privacy table ---------------- */
export function PrivacyTable() {
  const rows: [string, string, string, string, string][] = [
    ["Bid price", "No", "Own bid", "No", "Optional"],
    ["Requested quantity", "No", "Own quantity", "No", "Optional"],
    ["Clearing price", "Yes", "Yes", "Yes", "Yes"],
    ["Allocation", "No", "Own allocation", "Delivery-only access", "Optional"],
    ["Refund", "No", "Own refund", "No", "Optional"],
    ["Vesting balance", "No", "Own balance", "No", "Optional"],
  ];
  return (
    <div className="ptable">
      <table>
        <thead>
          <tr><th>Data type</th><th>Public</th><th>Bidder</th><th>Seller</th><th>Auditor</th></tr>
        </thead>
        <tbody>
          {rows.map((r) => (
            <tr key={r[0]}>
              <td>{r[0]}</td>
              <td className={r[1] === "Yes" ? "pub" : "enc"}>{r[1]}</td>
              <td className={r[2].startsWith("Own") ? "own" : "enc"}>{r[2]}</td>
              <td className={r[3] === "Yes" ? "pub" : "enc"}>{r[3]}</td>
              <td className="enc">{r[4]}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

/* ---------------- honest limitations ---------------- */
export function Limitations() {
  return (
    <div className="limits">
      <Kick>Honest limitations</Kick>
      <ul>
        <li>Confidential, not anonymous. Wallet addresses, timing, bid count, wrap activity, contract interactions and the clearing price after settlement are public.</li>
        <li>The public wallet cap is a rule, not a secret; the allocation it produces is encrypted.</li>
        <li>Allowlist tiers are public in this prototype; encrypted eligibility credentials are roadmap.</li>
        <li>Stop-out uniform price is not Vickrey. Bidders may shade toward the expected cutoff.</li>
        <li>KMS and the FHEVM coprocessor are trusted for correctness; the KMS proof binds handles and cleartexts.</li>
        <li>Testnet prototype with mock assets: not audited, not mainnet-ready, not an offering, not a mixer.</li>
        <li>Vesting is an internal encrypted ledger; an ERC-7984 delivery asset is roadmap.</li>
      </ul>
    </div>
  );
}

/* ---------------- CTA band ---------------- */
export function CtaBand() {
  return (
    <div className="cta-band">
      <div>
        <h2>Private demand. Public fairness.</h2>
        <p>Seal a bid in the open Judge Auction, or inspect the settled proof first.</p>
      </div>
      <div className="flex">
        <Link className="pbtn pbtn--gold" href="/app">Enter the live launch</Link>
        <Link className="pbtn pbtn--line" href="/proof" style={{ color: "var(--char-text)", borderColor: "var(--char-rule)" }}>Read the proof</Link>
      </div>
    </div>
  );
}
