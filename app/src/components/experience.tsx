"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { SealedEnvelope } from "./SealedEnvelope";
import { LaunchConsole } from "./sections";
import {
  FLAGSHIP_COMPLETED_AUCTION_ID,
  byId,
  formatUnits6,
} from "@/lib/evidence";

const FLAGSHIP = byId(FLAGSHIP_COMPLETED_AUCTION_ID)!;
const SEALED_BIDS = FLAGSHIP.transactions.filter((t) => t.label.startsWith("sealed bid")).length;
const CLEARING = formatUnits6(FLAGSHIP.settlement.clearingPriceRaw) ?? "6.00";

/* ------------------------------------------------------------------ */
/* Hero: sealed market illustration + headline                          */
/* ------------------------------------------------------------------ */

export function SealedMarketHero() {
  return (
    <div className="r5-hero">
      <div className="r5-hero-copy">
        <div className="r5-eyebrow">Confidential capital formation · BNB Chain</div>
        <h1 className="h-display r5-hero-h1">
          Private capital formation
          <br />
          <span className="italic r5-gold-italic">for public blockchains.</span>
        </h1>
        <p className="r5-hero-lead">
          ENVEL turns a token sale into sealed-bid demand. Bid prices and quantities are encrypted in the
          browser, ranked by Zama FHE without ever being decrypted, and settled at one public clearing price
          that anyone can verify on chain.
        </p>
        <div className="r5-hero-cta">
          <Link className="pbtn pbtn--wax r5-btn" href="/judge">
            Experience ENVEL →
          </Link>
          <Link className="pbtn pbtn--line r5-btn" href="/proof">
            Verify a settlement ↗
          </Link>
        </div>
        <div className="r5-hero-support">
          <span>90 seconds · No wallet required</span>
          <span className="r5-hero-honesty">Testnet · Mock assets · Confidential, not anonymous</span>
        </div>
      </div>

      <div className="r5-vault-card" aria-label="Completed auction summary">
        <div className="r5-vault-card-top">
          <span className="r5-vault-tag">Completed auction · BSC Testnet</span>
          <span className="r5-vault-live">Historical record</span>
        </div>

        <div className="r5-vault-art">
          <svg className="r5-align-lines" viewBox="0 0 420 280" aria-hidden="true" focusable="false">
            <line x1="24" y1="70" x2="396" y2="70" stroke="rgba(201,162,39,.28)" strokeWidth="1" strokeDasharray="2 5" />
            <line x1="24" y1="210" x2="396" y2="210" stroke="rgba(201,162,39,.28)" strokeWidth="1" strokeDasharray="2 5" />
            <line x1="210" y1="18" x2="210" y2="262" stroke="rgba(201,162,39,.18)" strokeWidth="1" />
            <circle cx="24" cy="70" r="2.5" fill="#c9a227" />
            <circle cx="396" cy="210" r="2.5" fill="#c9a227" />
          </svg>
          <div className="r5-env r5-env-back">
            <SealedEnvelope tone="charcoal" size={208} />
          </div>
          <div className="r5-env r5-env-front">
            <SealedEnvelope tone="ivory" size={252} />
          </div>
          <div className="r5-env r5-env-small">
            <SealedEnvelope tone="charcoal" size={150} />
          </div>
        </div>

        <div className="r5-vault-stats">
          <div className="r5-vstat">
            <div className="r5-vstat-k">Sealed bids</div>
            <div className="r5-vstat-v">{SEALED_BIDS}</div>
            <div className="r5-vstat-s">amounts never published</div>
          </div>
          <div className="r5-vstat r5-vstat--price">
            <div className="r5-vstat-k">Public clearing price</div>
            <div className="r5-vstat-v r5-tnum">
              {CLEARING}
              <small>cUSDC</small>
            </div>
            <div className="r5-vstat-s">one number, verified by KMS proof</div>
          </div>
        </div>

        <div className="r5-vault-actions">
          <Link className="pbtn pbtn--gold r5-btn" href="/judge#step-2">
            Play settlement replay
          </Link>
          <Link className="r5-textlink r5-textlink--onDark" href="/proof">
            View public settlement ↗
          </Link>
        </div>

        <details className="r5-hero-details">
          <summary>View auction details</summary>
          <div className="r5-hero-details-body">
            <LaunchConsole />
          </div>
        </details>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Interactive transparent vs confidential comparison                  */
/* ------------------------------------------------------------------ */

const ILLUSTRATIVE = [
  { name: "Fund A", note: "illustrative participant", bid: "9.80", qty: "40,000", outcome: "Loses — refunded" },
  { name: "Treasury B", note: "illustrative participant", bid: "8.40", qty: "60,000", outcome: "Loses — refunded" },
  { name: "Angel C", note: "illustrative participant", bid: "7.10", qty: "25,000", outcome: "Wins at clearing price" },
  { name: "Fund D", note: "illustrative participant", bid: "6.40", qty: "50,000", outcome: "Wins at clearing price" },
];

export function AuctionComparison({
  headingLevel = 2,
  compact = false,
}: {
  headingLevel?: 2 | 3;
  compact?: boolean;
}) {
  const [mode, setMode] = useState<"transparent" | "sealed">("transparent");
  const Heading = headingLevel === 2 ? "h2" : "h3";
  const sealed = mode === "sealed";

  return (
    <div className={`r5-compare ${compact ? "r5-compare--compact" : ""} ${sealed ? "is-sealed" : "is-transparent"}`}>
      <div className="r5-compare-head">
        <div>
          {headingLevel === 2 && <div className="r5-eyebrow">Transparent vs confidential</div>}
          <Heading className={headingLevel === 2 ? "h-display r5-h2" : "r5-h3"}>
            The market needs a price.
            <br />
            <span className="italic">It doesn&apos;t need your strategy.</span>
          </Heading>
        </div>
        <div className="r5-compare-right">
          <div className="r5-illus-badge" role="note">
            Illustrative example · Not on-chain data
          </div>
          <div className="r5-segrp" role="group" aria-label="Compare a transparent book with a sealed ENVEL book">
            <button
              type="button"
              className={!sealed ? "on" : ""}
              aria-pressed={!sealed}
              onClick={() => setMode("transparent")}
            >
              Transparent book
            </button>
            <button
              type="button"
              className={sealed ? "on" : ""}
              aria-pressed={sealed}
              onClick={() => setMode("sealed")}
            >
              Sealed with ENVEL
            </button>
          </div>
        </div>
      </div>

      <p className="r5-compare-lead" aria-live="polite">
        {sealed
          ? "Same four fictional participants. In a sealed ENVEL auction every price and quantity is encrypted; FHE ranks demand and the contract publishes one clearing price."
          : "Same four fictional participants. In a transparent auction anyone can read every bid, quantity and who is winning — and react to it."}
      </p>

      <div className="r5-compare-book" aria-live="polite">
        <div className="r5-book-head">
          <span>Participant</span>
          <span>{sealed ? "Bid price" : "Bid price (public)"}</span>
          <span>{sealed ? "Quantity" : "Quantity (public)"}</span>
          <span>{sealed ? "Public visibility" : "What everyone sees"}</span>
        </div>
        {ILLUSTRATIVE.map((p) => (
          <div className="r5-book-row" key={p.name}>
            <div className="r5-book-name">
              <b>{p.name}</b>
              <span>{p.note}</span>
            </div>
            <div className="r5-book-cell" data-label={sealed ? "Bid price" : "Bid price (public)"}>
              {sealed ? (
                <span className="r5-sealed-tag">
                  <SealedEnvelope tone="ivory" size={54} className="r5-mini-env" />
                  <span>
                    <b>Sealed</b>
                    <em>ciphertext handle</em>
                  </span>
                </span>
              ) : (
                <b className="r5-tnum">{p.bid} cUSDC</b>
              )}
            </div>
            <div className="r5-book-cell" data-label={sealed ? "Quantity" : "Quantity (public)"}>
              {sealed ? (
                <span className="r5-sealed-tag">
                  <SealedEnvelope tone="charcoal" size={54} className="r5-mini-env" />
                  <span>
                    <b>Sealed</b>
                    <em>encrypted input</em>
                  </span>
                </span>
              ) : (
                <b className="r5-tnum">{p.qty} tokens</b>
              )}
            </div>
            <div className="r5-book-cell" data-label={sealed ? "Public visibility" : "What everyone sees"}>
              {sealed ? (
                <span className="r5-book-hidden">Not public · computed in FHE</span>
              ) : (
                <span className="r5-book-visible">{p.outcome}</span>
              )}
            </div>
          </div>
        ))}
      </div>

      <div className="r5-compare-summary">
        <div>
          <span className="r5-sum-k">After the book closes</span>
          <div className="r5-sum-v">
            {sealed ? (
              <>
                <b className="r5-tnum">6.00 cUSDC</b> public clearing price · <b>4 sealed bids</b> · winner list not published
              </>
            ) : (
              <>
                Every bid stays on the record — competitors can copy the leader before the next round.
              </>
            )}
          </div>
        </div>
        <p className="r5-compare-caveat">
          {sealed
            ? "Confidential, not anonymous: wallet addresses, timing, bid count, wrap activity and the clearing price are public and can be correlated in small auctions."
            : "Transparent auctions are honest about price discovery — they are simply not private about strategy."}
        </p>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Glass Vault preview (static artwork, no duplicated animation)       */
/* ------------------------------------------------------------------ */

export function GlassVaultPreview() {
  const beats = [
    ["01", "Private demand", "Sealed price and quantity arrive as ciphertext handles."],
    ["02", "Encrypted ranking", "FHE compares, selects a top three and applies the wallet cap — without decrypting."],
    ["03", "One public number", "requestReveal() opens exactly b3; settle() verifies the KMS proof on chain."],
  ];
  return (
    <div className="r5-vault-preview">
      <div className="r5-vp-copy">
        <div className="r5-eyebrow r5-eyebrow--gold">Glass Vault · historical replay</div>
        <h2 className="h-display r5-h2 r5-on-dark">
          Sealed demand.
          <br />
          <span className="italic r5-gold-italic">A public settlement.</span>
        </h2>
        <p className="r5-vp-lead">
          A five-scene explanatory replay of the completed flagship auction. It is driven by the documented
          public record — not a live transaction, and no investor outcome is shown.
        </p>
        <div className="r5-vp-actions">
          <Link className="pbtn pbtn--gold r5-btn" href="/judge#step-2">
            Open the Glass Vault replay →
          </Link>
          <Link className="r5-textlink r5-textlink--onDark" href="/settlement">
            Inspect Settlement Room
          </Link>
        </div>
      </div>
      <div className="r5-vp-visual" aria-hidden="true">
        <div className="r5-vp-envs">
          <div className="r5-vp-env-a"><SealedEnvelope tone="charcoal" size={168} /></div>
          <div className="r5-vp-env-b"><SealedEnvelope tone="ivory" size={196} /></div>
          <div className="r5-vp-env-c"><SealedEnvelope tone="charcoal" size={140} /></div>
        </div>
        <div className="r5-vp-flow">
          <span>sealed inputs</span>
          <i />
          <span className="r5-vp-fhe">FHE</span>
          <i />
          <span>one public price</span>
        </div>
        <ol className="r5-vp-beats">
          {beats.map(([n, t, d]) => (
            <li key={n}>
              <span>{n}</span>
              <div>
                <b>{t}</b>
                <em>{d}</em>
              </div>
            </li>
          ))}
        </ol>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Privacy role explorer                                               */
/* ------------------------------------------------------------------ */

type RoleId = "public" | "investor" | "issuer" | "auditor";

const ROLES: { id: RoleId; name: string; tagline: string; summary: string }[] = [
  {
    id: "public",
    name: "Public observer",
    tagline: "Sees the market, never the bids",
    summary:
      "Contract rules, addresses, timing, bid count, wrap activity and the clearing price after settlement are public. Individual bid values, quantities, allocations and vesting balances are not.",
  },
  {
    id: "investor",
    name: "Investor / bidder",
    tagline: "Own outcome only",
    summary:
      "A bidder decrypts only their own bid, requested quantity, allocation, refund and vesting balance with their wallet. They never see anyone else's inputs.",
  },
  {
    id: "issuer",
    name: "Issuer / seller",
    tagline: "Rules and delivery, not strategy",
    summary:
      "The seller sets public rules before launch and receives access to winning allocations for delivery. The contract gives the seller no decryption path to losing bids, bid prices, refunds or vesting balances.",
  },
  {
    id: "auditor",
    name: "Auditor",
    tagline: "Optional, scoped access",
    summary:
      "No auditor is configured by default. Where an issuer names one at deployment, only the scope granted by the contract's ACL is decryptable; it is not a blanket view of every field.",
  },
];

type Access = "public" | "own" | "delivery" | "none" | "optional";

const MATRIX: { row: string; public: Access; investor: Access; issuer: Access; auditor: Access; note?: string }[] = [
  { row: "Contract rules, reserve, cap, vesting schedule", public: "public", investor: "public", issuer: "public", auditor: "public" },
  { row: "Wallet addresses, timing, bid count, wrap activity", public: "public", investor: "public", issuer: "public", auditor: "public" },
  { row: "Clearing price (after settlement)", public: "public", investor: "public", issuer: "public", auditor: "public" },
  { row: "Bid price", public: "none", investor: "own", issuer: "none", auditor: "optional" },
  { row: "Requested quantity", public: "none", investor: "own", issuer: "none", auditor: "optional" },
  { row: "Allocation", public: "none", investor: "own", issuer: "delivery", auditor: "optional" },
  { row: "Refund", public: "none", investor: "own", issuer: "none", auditor: "optional" },
  { row: "Vesting balance (v3)", public: "none", investor: "own", issuer: "none", auditor: "optional" },
  { row: "Winner list", public: "none", investor: "none", issuer: "none", auditor: "none", note: "The contract does not publish a winner list. Wallet activity remains public." },
];

const ACCESS_LABEL: Record<Access, string> = {
  public: "Public",
  own: "Own value only",
  delivery: "Winning allocations, delivery only",
  none: "No access",
  optional: "Optional — only if granted in deployment",
};

function accessClass(a: Access): string {
  return `r5-access r5-access--${a}`;
}

export function PrivacyRoleExplorer() {
  const [role, setRole] = useState<RoleId>("public");
  const active = useMemo(() => ROLES.find((r) => r.id === role)!, [role]);
  const visible = MATRIX.filter((m) => m[role] !== "none" || role === "public" || m.row === "Winner list");

  return (
    <div className="r5-roles">
      <div className="r5-roles-tabs" role="tablist" aria-label="Choose a role">
        {ROLES.map((r) => (
          <button
            key={r.id}
            type="button"
            role="tab"
            id={`role-tab-${r.id}`}
            aria-selected={role === r.id}
            aria-controls={`role-panel-${r.id}`}
            tabIndex={role === r.id ? 0 : -1}
            className={`r5-role-tab r5-role-tab--${r.id} ${role === r.id ? "on" : ""}`}
            onClick={() => setRole(r.id)}
            onKeyDown={(e) => {
              if (e.key !== "ArrowRight" && e.key !== "ArrowLeft") return;
              e.preventDefault();
              const i = ROLES.findIndex((x) => x.id === role);
              const next = (i + (e.key === "ArrowRight" ? 1 : ROLES.length - 1)) % ROLES.length;
              setRole(ROLES[next].id);
              const el = document.getElementById(`role-tab-${ROLES[next].id}`);
              el?.focus();
            }}
          >
            <span className="r5-role-glyph" aria-hidden="true">
              {r.id === "public" ? "◉" : r.id === "investor" ? "◆" : r.id === "issuer" ? "▣" : "◇"}
            </span>
            <span>
              <b>{r.name}</b>
              <em>{r.tagline}</em>
            </span>
          </button>
        ))}
      </div>

      <div
        className={`r5-role-panel r5-role-panel--${role}`}
        role="tabpanel"
        id={`role-panel-${role}`}
        aria-labelledby={`role-tab-${role}`}
        key={role}
      >
        <div className="r5-role-intro">
          <div className="r5-role-emblem" aria-hidden="true">
            {role === "public" ? "◉" : role === "investor" ? "◆" : role === "issuer" ? "▣" : "◇"}
          </div>
          <div>
            <div className="r5-eyebrow">{active.name}</div>
            <h3>{active.tagline}</h3>
            <p>{active.summary}</p>
          </div>
        </div>

        <ul className="r5-role-list">
          {visible.map((m) => (
            <li key={m.row} className={accessClass(m[role])}>
              <span className="r5-role-rowname">{m.row}</span>
              <span className="r5-role-access">
                <b>{ACCESS_LABEL[m[role]]}</b>
                {m.note && m[role] === "none" && <em>{m.note}</em>}
                {m[role] === "optional" && (
                  <em>Optional auditor access is granted by the deployment; it never creates a public view.</em>
                )}
              </span>
            </li>
          ))}
        </ul>

        <p className="r5-role-foot">
          Confidential, not anonymous. Public metadata can allow observers to infer some outcomes, particularly in
          small auctions. FHEVM and the KMS are trusted for correctness; this is a testnet prototype, not audited.
        </p>
      </div>
    </div>
  );
}
