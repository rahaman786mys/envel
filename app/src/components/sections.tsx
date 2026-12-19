import Link from "next/link";
import { Card } from "./blocks";
import { AUCTIONS, CATEGORY_META, FLAGSHIP_COMPLETED_AUCTION_ID, addressUrl, auctionQuery, byId, completedAuctions, formatUnits6, liveAuction } from "@/lib/evidence";
import { PERMISSION_ROWS, accessLabel } from "@/lib/permissions";
import { formatSchedule, parseDurationSeconds } from "@/lib/format";

/* ---------------- launch console (flagship completed auction) ---------------- */
export function LaunchConsole() {
  const a = byId(FLAGSHIP_COMPLETED_AUCTION_ID)!;
  const bids = a.transactions.filter((t) => t.label.startsWith("sealed bid")).length;
  const price = formatUnits6(a.settlement.clearingPriceRaw) ?? "UNKNOWN";
  return (
    <div className="console">
      <div className="console-top">
        <span>ENVEL / COMPLETED AUCTION</span>
        <b>REAL ON-CHAIN RECORD</b>
      </div>
      <div style={{ display: "flex", alignItems: "center", gap: 14, marginTop: 10 }}>
        <div className="console-stamp" style={{ position: "static", width: 46, height: 46, fontSize: 22, transform: "rotate(-8deg)" }}>
          <span>E</span>
        </div>
        <div>
          <div className="console-title" style={{ margin: 0 }}>{a.title}</div>
          <div className="console-sub">Flagship · BNB testnet 97 · {a.address.slice(0, 10)}…{a.address.slice(-6)}</div>
        </div>
      </div>
      <div className="console-rows">
        <div className="console-row"><span>Sale status</span><b className="gold">SETTLED</b></div>
        <div className="console-row"><span>Sealed bids</span><b className="gold">{bids}</b></div>
        <div className="console-row"><span>Clearing price</span><b className="gold">{price} cUSDC</b></div>
        <div className="console-row"><span>Winner list</span><b>not published</b></div>
        <div className="console-row"><span>Wallet cap</span><b>{a.parameters.walletCap ?? "n/a"} tokens</b></div>
        <div className="console-row"><span>Vesting</span><b>{a.parameters.vesting ? formatSchedule(parseDurationSeconds(a.parameters.vesting.cliff), parseDurationSeconds(a.parameters.vesting.duration)) : "n/a"}</b></div>
        <div className="console-row"><span>Source verification</span><b>{a.sourceVerification === "verified" ? "Sourcify ✓" : "not yet verified"}</b></div>
      </div>
      <div className="console-foot">
        <span>Historical on-chain record · last checked {a.lastChecked}</span>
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

/* ---------------- proof progression (driven by the evidence model) ---------------- */
export function ProofCards() {
  return (
    <div className="proof-grid">
      {completedAuctions().map((a) => {
        const meta = CATEGORY_META[a.category];
        const price = formatUnits6(a.settlement.clearingPriceRaw);
        return (
          <div className="proof-card" key={a.id}>
            <div className="ver">
              <b>{a.version.toUpperCase()}</b>
              <span className={`pchip ${meta.tone}`}>{meta.label}</span>
            </div>
            <h3>{a.title.replace(/^v\d · /, "")}</h3>
            <div className="addr">{a.address}</div>
            <ul>
              {a.features.slice(0, 4).map((f) => <li key={f}>{f}</li>)}
            </ul>
            <p className="small" style={{ marginTop: 12 }}>
              {price ? `Clearing price ${price} cUSDC. ` : ""}
              {a.sourceVerification === "verified" ? "Source verified on Sourcify." : "Source not yet verified."}
            </p>
            <div className="btns">
              <Link className="pbtn pbtn--ink pbtn--sm" href={auctionQuery(a.address)}>View proof</Link>
              <a className="pbtn pbtn--ghost pbtn--sm" href={addressUrl(a.address)} target="_blank" rel="noreferrer">Transactions</a>
              <a className="pbtn pbtn--ghost pbtn--sm" href="https://github.com/rahaman786mys/envel/tree/main/contracts/src" target="_blank" rel="noreferrer">Source</a>
            </div>
          </div>
        );
      })}
    </div>
  );
}

/* ---------------- two clear demonstration paths ---------------- */
export function DemoPaths() {
  const live = liveAuction();
  const flagship = AUCTIONS.find((a) => a.id === "v3-vesting-demo")!;
  return (
    <div className="grid-2">
      <div className="pcard dark">
        <span className="pchip pchip--green">{CATEGORY_META.LIVE_AUCTION.label}</span>
        <h3 style={{ marginTop: 12 }}>Current auction</h3>
        <p>{live.description}</p>
        <div className="mono-sm mt-2" style={{ color: "var(--char-muted)", wordBreak: "break-all" }}>{live.address}</div>
        <div className="flex mt-3">
          <Link className="pbtn pbtn--gold pbtn--sm" href={auctionQuery(live.address)}>Open the auction</Link>
          <a className="pbtn pbtn--line pbtn--sm" style={{ color: "var(--char-text)", borderColor: "var(--char-rule)" }} href={addressUrl(live.address)} target="_blank" rel="noreferrer">View contract</a>
        </div>
      </div>
      <div className="pcard">
        <span className={`pchip ${CATEGORY_META.COMPLETED_AUCTION.tone}`}>{CATEGORY_META.COMPLETED_AUCTION.label}</span>
        <h3 style={{ marginTop: 12 }}>Explore completed settlement</h3>
        <p>{flagship.description}</p>
        <div className="mono-sm mt-2" style={{ color: "var(--ink-3)", wordBreak: "break-all" }}>{flagship.address}</div>
        <div className="flex mt-3">
          <Link className="pbtn pbtn--ink pbtn--sm" href={auctionQuery(flagship.address)}>Inspect completed auction</Link>
          <Link className="pbtn pbtn--ghost pbtn--sm" href="/settlement">Settlement Room</Link>
        </div>
      </div>
    </div>
  );
}

/* ---------------- privacy table ---------------- */
export function PrivacyTable() {
  const roles = ["public", "investor", "issuer", "auditor"] as const;
  const headers = { public: "Public", investor: "Bidder", issuer: "Seller", auditor: "Auditor" };
  return (
    <div className="ptable">
      <table>
        <thead>
          <tr>
            <th>Data type</th>
            {roles.map((r) => (
              <th key={r}>{headers[r]}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {PERMISSION_ROWS.map((row) => (
            <tr key={row.id}>
              <td data-label="Data type">{row.row}</td>
              {roles.map((r) => (
                <td key={r} data-label={headers[r]} className={row[r] === "public" ? "pub" : row[r] === "own" ? "own" : "enc"}>
                  {accessLabel(row, r)}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
      <p className="small mt-2">
        Access describes the documented contract ACL. Optional auditor access exists only where a deployment grants it,
        and never creates a public view. The contract does not publish a winner list; wallet activity remains public.
      </p>
    </div>
  );
}

/* ---------------- honest limitations ---------------- */
export function Limitations() {
  return (
    <div className="limits">
      <ul>
        <li>Confidential, not anonymous. The contract does not publish a winner list, but wallet activity remains public: addresses, timing, bid count, wrap activity, claims and the clearing price after settlement can be seen and correlated.</li>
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
    <div className="cta-band r5-cta">
      <div>
        <h2>Private demand. Public fairness.</h2>
        <p>Walk the 90-second demonstration, or inspect the settled proof first. No wallet required.</p>
      </div>
      <div className="flex r5-cta-actions">
        <Link className="pbtn pbtn--gold r5-btn" href="/judge">Experience ENVEL →</Link>
        <Link className="pbtn r5-btn r5-btn--onDark" href="/proof">Read the proof</Link>
      </div>
    </div>
  );
}
