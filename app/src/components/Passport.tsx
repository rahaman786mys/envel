"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { AUCTION_ADDRESS } from "@/lib/config";
import {
  addressUrl,
  byAddress,
  formatUnits6,
  txUrl,
  type AuctionEvidence,
} from "@/lib/evidence";
import { formatUtcDate, shortAddress } from "@/lib/format";
import { CopyButton } from "./CopyButton";
import { StatusChip } from "./ui";

export function Passport() {
  const [address, setAddress] = useState<string>(AUCTION_ADDRESS);
  useEffect(() => {
    const q = new URLSearchParams(window.location.search).get("a");
    if (q && /^0x[0-9a-fA-F]{40}$/.test(q)) setAddress(q);
  }, []);

  const record = byAddress(address);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  const price = record ? formatUnits6(record.settlement.clearingPriceRaw) : undefined;
  const isLive = record?.category === "LIVE_AUCTION";
  const awaiting = record && !record.settlement.settled;

  function downloadPng() {
    const canvas = canvasRef.current;
    if (!canvas || !record) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    const W = 1600;
    const H = 1100;
    canvas.width = W;
    canvas.height = H;
    ctx.fillStyle = "#f2ead9";
    ctx.fillRect(0, 0, W, H);
    ctx.strokeStyle = "#8a1c1c";
    ctx.lineWidth = 3;
    ctx.strokeRect(28, 28, W - 56, H - 56);
    ctx.strokeStyle = "rgba(23,19,12,.25)";
    ctx.lineWidth = 1;
    ctx.strokeRect(44, 44, W - 88, H - 88);

    ctx.fillStyle = "#17130c";
    ctx.font = "700 66px Fraunces, Georgia, serif";
    ctx.fillText("ENVEL", 90, 150);
    ctx.font = "24px 'JetBrains Mono', monospace";
    ctx.fillStyle = "#8a1c1c";
    ctx.fillText("SETTLEMENT CERTIFICATE", 92, 190);
    ctx.fillStyle = "#3d362a";
    ctx.font = "22px 'JetBrains Mono', monospace";
    ctx.fillText("BNB SMART CHAIN TESTNET Â· CHAIN 97", 92, 232);

    const rows: [string, string][] = [
      ["STATUS", record.settlement.settled ? "SETTLED" : isLive ? "LIVE Â· AWAITING SETTLEMENT" : "UNSETTLED"],
      ["VERSION", record.version.toUpperCase()],
      ["CONTRACT", record.address],
      ["CLEARING PRICE", price ? `${price} cUSDC` : "NOT YET PUBLIC"],
      ["PUBLIC BID COUNT", String(record.transactions.filter((t) => t.label.startsWith("sealed bid")).length)],
      ["SOURCE VERIFICATION", record.sourceVerification === "verified" ? "SOURCIFY VERIFIED" : "NOT YET VERIFIED"],
      ["EVIDENCE LAST CHECKED", record.lastChecked ?? "UNKNOWN"],
      ["KMS SETTLEMENT PROOF", record.settlement.settleTx ? "VERIFIED ON-CHAIN (see tx)" : "NOT AVAILABLE"],
    ];
    let y = 300;
    for (const [k, v] of rows) {
      ctx.fillStyle = "#6b6252";
      ctx.font = "20px 'JetBrains Mono', monospace";
      ctx.fillText(k, 92, y);
      ctx.fillStyle = "#17130c";
      ctx.font = "600 24px 'JetBrains Mono', monospace";
      const clipped = v.length > 66 ? v.slice(0, 63) + "â€¦" : v;
      ctx.fillText(clipped, 470, y);
      ctx.strokeStyle = "rgba(23,19,12,.18)";
      ctx.beginPath();
      ctx.moveTo(92, y + 18);
      ctx.lineTo(W - 92, y + 18);
      ctx.stroke();
      y += 62;
    }

    ctx.fillStyle = "#3d362a";
    ctx.font = "italic 22px Fraunces, Georgia, serif";
    ctx.fillText("Public evidence only. Individual bids, allocations, refunds and vesting balances are", 92, 860);
    ctx.fillText("not included. Confidential, not anonymous. Testnet prototype with mock assets.", 92, 892);
    ctx.fillStyle = "#8a1c1c";
    ctx.font = "700 26px 'JetBrains Mono', monospace";
    ctx.save();
    ctx.translate(1290, 960);
    ctx.rotate(-0.08);
    ctx.strokeStyle = "#8a1c1c";
    ctx.lineWidth = 3;
    ctx.strokeRect(-120, -46, 240, 92);
    ctx.fillText("ENVEL", -86, -3);
    ctx.font = "18px 'JetBrains Mono', monospace";
    ctx.fillText(record.settlement.settled ? "SETTLED" : "PENDING", -60, 28);
    ctx.restore();

    const url = canvas.toDataURL("image/png");
    const a = document.createElement("a");
    a.href = url;
    a.download = `envel-passport-${record.address.slice(0, 8)}.png`;
    a.click();
  }

  return (
    <div className="passport-wrap">
      <div className="passport-tools">
        <label className="passport-pick">
          Auction
          <input value={address} onChange={(e) => setAddress(e.target.value)} spellCheck={false} aria-label="Auction contract address" />
        </label>
        <CopyButton value={`${typeof window !== "undefined" ? window.location.origin + window.location.pathname : ""}?a=${address}`} label="Copy link" />
        <button className="pbtn pbtn--ink pbtn--sm" onClick={downloadPng} disabled={!record}>Download PNG</button>
        <button className="pbtn pbtn--ghost pbtn--sm" onClick={() => window.print()} disabled={!record}>Print</button>
      </div>

      {!record ? (
        <div className="empty" style={{ marginTop: 20 }}>
          <div className="empty-title">No public evidence record for this address</div>
          <p>The passport only shows documented public records. Try the live Judge Auction (<Link href={`/passport?a=${AUCTION_ADDRESS}`}>{shortAddress(AUCTION_ADDRESS)}</Link>) or a completed auction from the <Link href="/proof">proof page</Link>.</p>
        </div>
      ) : (
        <article className="passport" aria-label={`Settlement certificate for ${record.title}`}>
          <header className="passport-head">
            <div>
              <div className="passport-brand">ENVEL</div>
              <div className="passport-k">Settlement certificate</div>
            </div>
            <div className="passport-head-right">
              <StatusChip kind={record.category} />
              <div className="mono-sm">BNB Smart Chain Testnet Â· chain {record.chainId}</div>
            </div>
          </header>

          <h2 className="passport-title">{record.title}</h2>
          <p className="passport-desc">{record.description}</p>

          <div className="passport-price">
            <div className="passport-price-k">Clearing price</div>
            <div className="passport-price-v">{awaiting ? "Awaiting settlement" : price ? `${price}` : "UNKNOWN"}{!awaiting && price ? <span>cUSDC</span> : null}</div>
            <div className="passport-price-s">{awaiting ? "No price is public before settlement. Nothing is fabricated." : "The only publicly decrypted value."}</div>
          </div>

          <dl className="passport-rows">
            <div><dt>Contract</dt><dd className="mono">{record.address}</dd></div>
            <div><dt>Version</dt><dd>{record.version.toUpperCase()}</dd></div>
            <div><dt>Status</dt><dd>{record.settlement.settled ? "Settled" : isLive ? "Live Â· open" : "Unsettled"}</dd></div>
            <div><dt>Public bid count</dt><dd>{record.transactions.filter((t) => t.label.startsWith("sealed bid")).length || "see contract"}</dd></div>
            <div><dt>Closing time</dt><dd>{record.parameters.closeTime ? formatUtcDate(record.parameters.closeTime) : "UNKNOWN"}</dd></div>
            <div><dt>Source verification</dt><dd>{record.sourceVerification === "verified" ? "Sourcify âœ“ (creation + runtime)" : "Not yet verified"}</dd></div>
            <div><dt>KMS settlement proof</dt><dd>{record.settlement.settleTx ? "Verified on-chain in settle()" : "Not available"}</dd></div>
            <div><dt>Evidence last checked</dt><dd>{record.lastChecked ?? "UNKNOWN"}</dd></div>
          </dl>

          {record.settlement.requestRevealTx || record.settlement.settleTx ? (
            <div className="passport-txs">
              {record.settlement.requestRevealTx && <a href={txUrl(record.settlement.requestRevealTx)} target="_blank" rel="noreferrer">requestReveal tx â†—</a>}
              {record.settlement.settleTx && <a href={txUrl(record.settlement.settleTx)} target="_blank" rel="noreferrer">settle tx â†—</a>}
              <a href={addressUrl(record.address)} target="_blank" rel="noreferrer">contract â†—</a>
            </div>
          ) : null}

          <div className="passport-columns">
            <div>
              <div className="passport-col-k">Public</div>
              <ul>
                <li>Contract parameters (reserve, cap, vesting schedule)</li>
                <li>Participant addresses, timing, bid count</li>
                <li>Clearing price after settlement</li>
                <li>Settlement and reveal transaction hashes</li>
              </ul>
            </div>
            <div>
              <div className="passport-col-k">Confidential</div>
              <ul>
                <li>Bid prices and requested quantities</li>
                <li>Allocations and refunds (bidder only)</li>
                <li>Vesting balances (bidder only)</li>
                <li>Winner identities: not published by the contract (wallet activity is public)</li>
              </ul>
            </div>
          </div>

          <footer className="passport-foot">
            Public evidence only. Generated from {record.provenance}. Confidential, not anonymous. Testnet prototype with
            mock assets; not audited; not an offering. Source verification (Sourcify) and KMS proof verification are
            different checks and are reported separately.
          </footer>
        </article>
      )}

      <canvas ref={canvasRef} style={{ display: "none" }} aria-hidden="true" />
    </div>
  );
}

