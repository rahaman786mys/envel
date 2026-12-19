"use client";

import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import {
  AUCTIONS,
  AUCTION_STATE_META,
  FLAGSHIP_COMPLETED_AUCTION_ID,
  addressUrl,
  auctionState,
  byAddress,
  byId,
  formatUnits6,
  txUrl,
  type AuctionEvidence,
} from "@/lib/evidence";
import { formatSchedule, formatUtcDate, parseDurationSeconds, shortAddress } from "@/lib/format";
import { confidentialRows } from "@/lib/permissions";
import { capsFor } from "@/lib/versions";
import { CopyButton } from "./CopyButton";
import { StatusChip } from "./ui";

const ADDRESS_RE = /^0x[0-9a-fA-F]{40}$/;
const FLAGSHIP = byId(FLAGSHIP_COMPLETED_AUCTION_ID)!;


function bidCount(record: AuctionEvidence): { value: string; note?: string } {
  const n = record.transactions.filter((t) => t.label.startsWith("sealed bid")).length;
  if (n > 0) return { value: String(n) };
  if (record.category === "LIVE_AUCTION") return { value: "Not yet recorded", note: "No bid transaction hashes are published in the deployment record." };
  return { value: "Not recorded" };
}

export function Passport() {
  const [address, setAddress] = useState<string>(FLAGSHIP.address);
  const [ready, setReady] = useState(false);
  useEffect(() => {
    const q = new URLSearchParams(window.location.search).get("a");
    if (q && q.trim()) setAddress(q.trim());
    setReady(true);
  }, []);

  const record = byAddress(address);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  const price = record ? formatUnits6(record.settlement.clearingPriceRaw) : undefined;
  const state = record ? auctionState(record) : undefined;
  const awaiting = Boolean(record && !record.settlement.settled && !record.settlement.failed);

  function syncUrl(next: string) {
    if (typeof window === "undefined") return;
    const url = new URL(window.location.href);
    if (ADDRESS_RE.test(next)) url.searchParams.set("a", next);
    else url.searchParams.delete("a");
    window.history.replaceState(null, "", url.toString());
  }

  function chooseRecord(id: string) {
    const next = byId(id);
    if (!next) return;
    setAddress(next.address);
    syncUrl(next.address);
  }

  function onAddressInput(value: string) {
    setAddress(value);
    if (ADDRESS_RE.test(value.trim())) syncUrl(value.trim());
  }

  const jsonRows = useMemo(() => {
    if (!record) return null;
    const r = record;
    return { r, price: formatUnits6(r.settlement.clearingPriceRaw) };
  }, [record]);

  function downloadPng() {
    const canvas = canvasRef.current;
    if (!canvas || !jsonRows) return;
    const { r, price: p } = jsonRows;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    const W = 1600;
    const H = 1180;
    canvas.width = W;
    canvas.height = H;
    ctx.fillStyle = "#f2ead9";
    ctx.fillRect(0, 0, W, H);
    ctx.strokeStyle = "#8a2a22";
    ctx.lineWidth = 3;
    ctx.strokeRect(28, 28, W - 56, H - 56);
    ctx.strokeStyle = "rgba(23,19,12,.25)";
    ctx.lineWidth = 1;
    ctx.strokeRect(44, 44, W - 88, H - 88);

    ctx.fillStyle = "#17130c";
    ctx.font = "700 66px Fraunces, Georgia, serif";
    ctx.fillText("ENVEL", 90, 146);
    ctx.font = "22px 'JetBrains Mono', monospace";
    ctx.fillStyle = "#8a2a22";
    ctx.fillText("SETTLEMENT PASSPORT", 92, 188);
    ctx.fillStyle = "#3d362a";
    ctx.font = "20px 'JetBrains Mono', monospace";
    ctx.fillText("BNB SMART CHAIN TESTNET · CHAIN 97", 92, 228);

    ctx.fillStyle = "#17130c";
    ctx.font = "600 38px Fraunces, Georgia, serif";
    ctx.fillText(r.title, 92, 300);

    const rows: [string, string][] = [
      ["STATUS", r.settlement.settled ? "Settled" : r.settlement.failed ? "Failed — refunds" : "Open — awaiting settlement"],
      ["CLEARING PRICE", r.settlement.settled && p ? `${p} cUSDC` : "Not yet public"],
      ["VERSION", r.version.toUpperCase()],
      ["CONTRACT", r.address],
      ["PUBLIC BID COUNT", bidCount(r).value],
      ["CLOSING TIME", r.parameters.closeTime ? formatUtcDate(r.parameters.closeTime) : "Not recorded"],
      ["SOURCE VERIFICATION", r.sourceVerification === "verified" ? "Sourcify — creation + runtime match" : "Not yet verified on Sourcify"],
      ["KMS SETTLEMENT PROOF", r.settlement.settleTx ? "Settle transaction recorded on chain (separate check)" : "Not available"],
      ["EVIDENCE LAST CHECKED", r.lastChecked ?? "Not recorded"],
    ];
    let y = 356;
    for (const [k, v] of rows) {
      ctx.fillStyle = "#6b6252";
      ctx.font = "19px 'JetBrains Mono', monospace";
      ctx.fillText(k, 92, y);
      ctx.fillStyle = "#17130c";
      ctx.font = k === "CLEARING PRICE" ? "700 30px Fraunces, Georgia, serif" : "600 21px 'JetBrains Mono', monospace";
      const clipped = v.length > 62 ? v.slice(0, 59) + "…" : v;
      ctx.fillText(clipped, 470, y);
      ctx.strokeStyle = "rgba(23,19,12,.18)";
      ctx.beginPath();
      ctx.moveTo(92, y + 16);
      ctx.lineTo(W - 92, y + 16);
      ctx.stroke();
      y += k === "CLEARING PRICE" ? 64 : 56;
    }

    ctx.fillStyle = "#3d362a";
    ctx.font = "italic 21px Fraunces, Georgia, serif";
    ctx.fillText("Public evidence only. Individual bids, allocations, refunds and vesting balances are not included.", 92, 900);
    ctx.fillText("Confidential, not anonymous. Testnet prototype with mock assets. Not a certification, audit or proof of delivery.", 92, 934);

    ctx.save();
    ctx.translate(1310, 1010);
    ctx.rotate(-0.07);
    ctx.strokeStyle = "#8a2a22";
    ctx.fillStyle = "rgba(138,42,34,.07)";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(0, 0, 76, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(0, 0, 63, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = "#8a2a22";
    ctx.textAlign = "center";
    ctx.font = "700 26px Fraunces, Georgia, serif";
    ctx.fillText("ENVEL", 0, -2);
    ctx.font = "14px 'JetBrains Mono', monospace";
    ctx.fillText(r.settlement.settled ? "SETTLED" : "PENDING", 0, 22);
    ctx.restore();

    const url = canvas.toDataURL("image/png");
    const a = document.createElement("a");
    a.href = url;
    a.download = `envel-passport-${r.address.slice(0, 8)}.png`;
    a.click();
  }

  const counts = record ? bidCount(record) : null;
  const vesting = record?.parameters.vesting;

  return (
    <div className="passport-wrap">
      <div className="passport-tools r5-passport-tools">
        <label className="passport-pick">
          Documented record
          <select
            value={record?.id ?? ""}
            onChange={(e) => chooseRecord(e.target.value)}
            aria-label="Choose a documented auction record"
          >
            {!record && <option value="">Custom address (no documented record)</option>}
            {AUCTIONS.map((a) => (
              <option key={a.id} value={a.id}>
                {a.title} — {shortAddress(a.address)}
              </option>
            ))}
          </select>
        </label>
        <label className="passport-pick">
          Address
          <input
            value={address}
            onChange={(e) => onAddressInput(e.target.value)}
            spellCheck={false}
            aria-label="Auction contract address"
            aria-invalid={ready && !record}
          />
        </label>
        <div className="r5-passport-actions">
          <CopyButton
            value={`${typeof window !== "undefined" ? window.location.origin + window.location.pathname : ""}?a=${address}`}
            label="Copy link"
          />
          <button className="pbtn pbtn--ink pbtn--sm" onClick={downloadPng} disabled={!record}>
            Download PNG
          </button>
          <button className="pbtn pbtn--ghost pbtn--sm" onClick={() => window.print()} disabled={!record}>
            Print
          </button>
        </div>
      </div>

      {!record ? (
        <div className="empty r5-passport-empty" role="status">
          <div className="empty-title">No documented public record for this address</div>
          <p>
            <code className="mono">{address || "(empty)"}</code> is not one of the four auctions recorded in the deployment
            record. Nothing is substituted for it and no values are invented.
          </p>
          <p className="r5-passport-empty-links">
            <Link className="pbtn pbtn--ink pbtn--sm" href={`/passport?a=${FLAGSHIP.address}`}>
              Open flagship completed record
            </Link>
            <Link href="/proof">See documented records</Link>
          </p>
        </div>
      ) : (
        <article className="passport r5-passport" aria-label={`Settlement passport for ${record.title}`}>
          <header className="passport-head r5-passport-head">
            <div>
              <div className="passport-brand">ENVEL</div>
              <div className="passport-k">Settlement passport</div>
            </div>
            <div className="r5-passport-seal" aria-hidden="true">
              <svg viewBox="0 0 120 120" width="104" height="104" role="presentation" focusable="false">
                <circle cx="60" cy="60" r="54" fill="#8f2b23" />
                <circle cx="60" cy="60" r="47" fill="none" stroke="rgba(255,240,220,.55)" strokeWidth="1.5" strokeDasharray="3 4" />
                <circle cx="60" cy="60" r="38" fill="none" stroke="rgba(255,240,220,.4)" strokeWidth="1" />
                <text x="60" y="54" textAnchor="middle" fontFamily="Fraunces, Georgia, serif" fontWeight="700" fontSize="21" fill="#f7ecdc" letterSpacing="2">ENVEL</text>
                <text x="60" y="74" textAnchor="middle" fontFamily="'JetBrains Mono', monospace" fontSize="9" fill="#f7ecdc" letterSpacing="2.2">
                  {state === "SETTLED" ? "SETTLED" : state === "FAILED" ? "FAILED" : "OPEN"}
                </text>
              </svg>
            </div>
          </header>

          <div className="r5-passport-statusrow">
            <StatusChip kind={record.category} />
            {state && <span className={`pchip ${AUCTION_STATE_META[state].tone}`}>{AUCTION_STATE_META[state].label}</span>}
            <span className="mono-sm">{record.network} · chain {record.chainId}</span>
          </div>

          <h2 className="passport-title">{record.title}</h2>
          <p className="passport-desc">{record.description}</p>

          <div className="passport-price r5-passport-price">
            <div>
              <div className="passport-price-k">Clearing price</div>
              <div className="passport-price-v">
                {record.settlement.settled && price ? (
                  <>
                    {price}
                    <span>cUSDC</span>
                  </>
                ) : record.settlement.failed ? (
                  "No sale"
                ) : (
                  <span className="r5-passport-pending">Awaiting settlement</span>
                )}
              </div>
            </div>
            <div className="passport-price-s">
              {awaiting
                ? "No clearing price is public before settlement. Nothing is predicted or fabricated."
                : record.settlement.failed
                  ? "Fewer than three valid bids: no sale, every bidder refunded in full."
                  : "The only bid-derived value the contract makes publicly decryptable after settlement."}
            </div>
          </div>

          <div className="r5-passport-grid">
            <section aria-label="Record metadata">
              <h3 className="r5-passport-k">Record</h3>
              <dl className="passport-rows r5-passport-rows">
                <div><dt>Contract</dt><dd className="mono">{record.address}</dd></div>
                <div><dt>Version</dt><dd>{record.version.toUpperCase()}</dd></div>
                <div><dt>Public bid count</dt><dd>{counts?.value}</dd></div>
                <div><dt>Closing time</dt><dd>{record.parameters.closeTime ? formatUtcDate(record.parameters.closeTime) : "Not recorded"}</dd></div>
                <div><dt>Reserve price</dt><dd>{record.parameters.reservePriceRaw ? `${formatUnits6(record.parameters.reservePriceRaw)} cUSDC` : "Not recorded"}</dd></div>
                <div><dt>Wallet cap (FHE)</dt><dd>{record.parameters.walletCap ?? "None in this version"}</dd></div>
                <div><dt>Vesting</dt><dd>{vesting ? `${vesting.start} · ${formatSchedule(parseDurationSeconds(vesting.cliff), parseDurationSeconds(vesting.duration))}` : "None in this version"}</dd></div>
                <div><dt>Evidence last checked</dt><dd>{record.lastChecked ?? "Not recorded"}</dd></div>
              </dl>
              <p className="r5-passport-note">
                Public evidence only. Confidential, not anonymous: participation, timing and wallet activity remain public and
                may allow observers to infer some outcomes in small auctions.
              </p>
            </section>

            <section aria-label="Verification and transactions">
              <h3 className="r5-passport-k">Verification — two separate checks</h3>
              <dl className="r5-passport-verify">
                <div>
                  <dt>Source verification (Sourcify)</dt>
                  <dd>
                    {record.sourceVerification === "verified" ? (
                      <>
                        <span className="r5-ok">✓</span> Verified — creation + runtime match
                      </>
                    ) : (
                      "Not yet verified"
                    )}
                    <span className="r5-verify-sub">Does not attest to audit or correctness.</span>
                  </dd>
                </div>
                <div>
                  <dt>KMS settlement proof</dt>
                  <dd>
                    {record.settlement.settleTx ? (
                      <>
                        <span className="r5-ok">✓</span> Settle transaction recorded on chain
                      </>
                    ) : (
                      "Not available before settlement"
                    )}
                    <span className="r5-verify-sub">A different check from source verification.</span>
                  </dd>
                </div>
              </dl>

              <h3 className="r5-passport-k r5-passport-txk">Public transactions</h3>
              <div className="passport-txs r5-passport-txs">
                {record.settlement.requestRevealTx && (
                  <a href={txUrl(record.settlement.requestRevealTx)} target="_blank" rel="noreferrer">
                    requestReveal tx ↗
                  </a>
                )}
                {record.settlement.settleTx && (
                  <a href={txUrl(record.settlement.settleTx)} target="_blank" rel="noreferrer">
                    settle tx ↗
                  </a>
                )}
                <a href={addressUrl(record.address)} target="_blank" rel="noreferrer">
                  contract ↗
                </a>
              </div>

              <div className="passport-columns r5-passport-cols">
                <div>
                  <div className="passport-col-k">Public</div>
                  <ul>
                    <li>Contract parameters (reserve, cap, vesting schedule)</li>
                    <li>Participant addresses, timing, bid count, wrap activity</li>
                    <li>Clearing price after settlement</li>
                    <li>Settlement and reveal transaction hashes</li>
                  </ul>
                </div>
                <div>
                  <div className="passport-col-k">Confidential</div>
                  <ul>
                    {confidentialRows(capsFor(record.version)).map((row) => (
                      <li key={row.id}>
                        {row.row} ({row.ownLabel ? row.ownLabel.toLowerCase() : "bidder"} only
                        {row.issuer === "delivery" ? "; seller delivery access to allocations" : ""}
                        {row.auditor === "optional" ? "; auditor only if authorized" : ""})
                      </li>
                    ))}
                    <li>Winner list — not published by the contract (wallet activity remains public)</li>
                  </ul>
                </div>
              </div>
            </section>
          </div>

          <footer className="passport-foot">
            Public evidence only, generated from {record.provenance}. Confidential, not anonymous. Testnet prototype with mock
            assets. This passport is not a certification, audit, or proof that tokens were delivered. Source verification
            (Sourcify) and KMS settlement proof verification are different checks and are reported separately.
          </footer>
        </article>
      )}

      <canvas ref={canvasRef} style={{ display: "none" }} aria-hidden="true" />
    </div>
  );
}
