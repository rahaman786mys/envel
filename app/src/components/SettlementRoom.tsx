"use client";

import Link from "next/link";
import { useReadContract } from "wagmi";
import { formatUnits } from "viem";
import { auctionAbi } from "@/lib/config";
import { CATEGORY_META, addressUrl, completedAuctions, formatUnits6, liveAuction, txUrl } from "@/lib/evidence";
import { PrivacyTable } from "./sections";

export function SettlementRoom() {
  const live = liveAuction();
  const a = { address: live.address, abi: auctionAbi } as const;
  const { data: phase, isError } = useReadContract({ ...a, functionName: "phase" });
  const { data: bidCount } = useReadContract({ ...a, functionName: "bidCount" });
  const { data: clearing } = useReadContract({ ...a, functionName: "clearingPrice" });
  const { data: reserve } = useReadContract({ ...a, functionName: "reservePrice" });
  const { data: cap } = useReadContract({ ...a, functionName: "walletCap" });
  const { data: settled } = useReadContract({ ...a, functionName: "settled" });
  const { data: closeTime } = useReadContract({ ...a, functionName: "closeTime" });

  const loading = phase === undefined && !isError;
  const unavailable = isError;
  const phaseName = phase === undefined ? undefined : ["Open", "Closed", "Revealed", "Settled", "Failed", "Cancelled"][Number(phase)] ?? "?";
  const liveMeta = CATEGORY_META.LIVE_AUCTION;

  const show = (v?: bigint, dp = 6) => (v === undefined ? (unavailable ? "unavailable" : "loading…") : formatUnits(v, dp));

  return (
    <div>
      <div className="room2">
        <div className="room2-head">
          <div>
            <div className="flex">
              <span className={`pchip ${liveMeta.tone}`}>{liveMeta.label}</span>
              <span className="pchip">chain {live.chainId}</span>
            </div>
            <div className="room2-title" style={{ marginTop: 12 }}>LUMEN GENESIS</div>
            <div className="room2-addr" style={{ wordBreak: "break-all" }}>
              {live.address} ·{" "}
              <a href={addressUrl(live.address)} target="_blank" rel="noreferrer">BscScan ↗</a>
            </div>
          </div>
          <div className="room2-phase">
            <span className={`phase2 ${Number(phase) === 0 ? "open" : ""}`}>
              <span className="dot" />
              {loading ? "Loading auction status…" : unavailable ? "Current status unavailable" : phaseName}
            </span>
            <span className="room2-count">
              {closeTime ? `closes ${new Date(Number(closeTime) * 1000).toUTCString()}` : ""}
            </span>
          </div>
        </div>

        <div className="stat2-grid">
          <div className="stat2"><div className="stat2-k">Submitted bids</div><div className="stat2-v">{bidCount?.toString() ?? show(undefined)}</div><div className="stat2-s">sealed</div></div>
          <div className="stat2"><div className="stat2-k">Clearing price</div><div className="stat2-v gold">{settled && !failed(clearing) ? show(clearing) : "sealed"}<small>cUSDC</small></div><div className="stat2-s">b3 only</div></div>
          <div className="stat2"><div className="stat2-k">Winner list</div><div className="stat2-v teal">Not published</div><div className="stat2-s">wallet activity is public</div></div>
          <div className="stat2"><div className="stat2-k">Reserve / cap</div><div className="stat2-v">{show(reserve)}<small>/ {cap?.toString() ?? "…"}</small></div><div className="stat2-s">public rules</div></div>
        </div>

        <div className="room2-links">
          <Link href={`/app/?a=${live.address}`}>Open current auction →</Link>
          <a href={addressUrl(live.address)} target="_blank" rel="noreferrer">Contract on BscScan</a>
          <a href="https://github.com/rahaman786mys/envel/blob/main/contracts/deployments/97.json" target="_blank" rel="noreferrer">Deployment record</a>
          <a href="https://github.com/rahaman786mys/envel/tree/main/docs" target="_blank" rel="noreferrer">Documentation</a>
        </div>
        <p className="hint2" style={{ marginTop: 12 }}>
          {unavailable
            ? "The public RPC did not answer. The historical records below are static and remain available."
            : "Status is read live from chain 97. Historical records below are static evidence and do not depend on the RPC."}
        </p>
      </div>

      <div className="mt-4">
        <div className="sec-head">
          <h2 className="h-display h-3">Settlement timeline (completed auctions)</h2>
          <p>Each completed auction went through these stages; the Judge Auction is still before settlement.</p>
        </div>
        <ol className="timeline">
          <li className="done"><div className="tt">Bids encrypted</div><div className="td">one encrypted price + quantity per wallet</div></li>
          <li className="done"><div className="tt">Quantities encrypted</div><div className="td">separate input, verified against the auction contract</div></li>
          <li className="done"><div className="tt">FHE ranking completed</div><div className="td">encrypted top three + encrypted leader indices, constant circuit</div></li>
          <li className="done"><div className="tt">Only b3 reveal requested</div><div className="td">requestReveal() makes exactly one handle publicly decryptable</div></li>
          <li className="done"><div className="tt">KMS proof verified</div><div className="td">settle() checks FHE.checkSignatures against the stored handle</div></li>
          <li className="done"><div className="tt">Settlement completed</div><div className="td">clearing price fixed · seller paid 3 × price</div></li>
          <li className="done"><div className="tt">Winner-blind claims executed</div><div className="td">same call and events for winners and losers</div></li>
          <li className="done"><div className="tt">Private vesting positions created (v3)</div><div className="td">encrypted allocation, claimed and claimable</div></li>
        </ol>
      </div>

      <div className="mt-4">
        <div className="sec-head">
          <h2 className="h-display h-3">Privacy table</h2>
          <p>Only permissions implemented by the contract are claimed.</p>
        </div>
        <PrivacyTable />
      </div>

      <div className="mt-4">
        <div className="sec-head">
          <h2 className="h-display h-3">Completed auction receipts</h2>
          <p>One receipt per deployment. Every record is tied to a single contract address.</p>
        </div>

        {completedAuctions().map((p) => (
          <div key={p.id} className="receipt2" style={{ marginTop: 20 }}>
            <div className="flex between" style={{ flexWrap: "wrap" }}>
              <div>
                <div className="rk">
                  {CATEGORY_META[p.category].label} · {p.version.toUpperCase()} · BSC testnet 97
                </div>
                <h3 style={{ marginBottom: 8 }}>{p.title}</h3>
              </div>
              <span className="pchip pchip--gold">{formatUnits6(p.settlement.clearingPriceRaw)} cUSDC</span>
            </div>

            <div className="rrow"><span>Contract</span><b style={{ wordBreak: "break-all" }}>{p.address}</b></div>
            <div className="rrow"><span>Settled</span><b>{p.settlement.settled ? "yes" : "no"}</b></div>
            <div className="rrow"><span>Source verification</span><b>{p.sourceVerification === "verified" ? "Sourcify ✓ (creation + runtime)" : "not yet verified"}</b></div>
            <div className="rrow"><span>Evidence last checked</span><b>{p.lastChecked ?? "UNKNOWN"}</b></div>

            {p.reviewNotes && (
              <div style={{ marginTop: 18, display: "grid", gridTemplateColumns: "1fr 1fr", gap: 18 }}>
                <div>
                  <div className="rk" style={{ color: "var(--green)" }}>What this proves</div>
                  <p className="small">{p.reviewNotes.proves}</p>
                  <div className="rk" style={{ color: "var(--red)", marginTop: 12 }}>What remains public</div>
                  <p className="small">{p.reviewNotes.remainsPublic}</p>
                </div>
                <div>
                  <div className="rk" style={{ color: "var(--teal)" }}>What remains encrypted</div>
                  <p className="small">{p.reviewNotes.remainsEncrypted}</p>
                  <div className="rk" style={{ color: "var(--ink-3)", marginTop: 12 }}>What this does not prove</div>
                  <p className="small">{p.reviewNotes.doesNotProve}</p>
                </div>
              </div>
            )}

            <div style={{ marginTop: 16, fontFamily: "var(--mono)", fontSize: 11.5, lineHeight: 2 }}>
              {p.transactions.slice(0, 8).map((t, i) => (
                <div key={`${t.hash}-${i}`} style={{ display: "flex", justifyContent: "space-between", gap: 14, borderBottom: "1px dashed rgba(107,98,82,.35)" }}>
                  <span style={{ color: "var(--ink-3)" }}>{t.label}</span>
                  <a style={{ color: "var(--teal)" }} href={txUrl(t.hash)} target="_blank" rel="noreferrer">{t.hash.slice(0, 14)}…{t.hash.slice(-8)}</a>
                </div>
              ))}
              {p.transactions.length > 8 && (
                <div style={{ color: "var(--ink-3)", marginTop: 6 }}>+{p.transactions.length - 8} more transactions in the deployment record</div>
              )}
            </div>

            <div className="flex mt-3">
              <Link className="pbtn pbtn--ink pbtn--sm" href={`/app/?a=${p.address}`}>Open completed auction</Link>
              <a className="pbtn pbtn--ghost pbtn--sm" href={addressUrl(p.address)} target="_blank" rel="noreferrer">BscScan</a>
            </div>

            {p.fixture && p.fixture.length > 0 && (
              <details className="fixture">
                <summary>Owner-disclosed test fixture — not protocol output</summary>
                <p className="small">
                  These values were disclosed voluntarily by the test participants. They are not public decryption
                  outputs and are not shown in Judge Mode, the Glass Vault, the Passport or promotional material.
                </p>
                <div className="rtable" style={{ marginTop: 8 }}>
                  <table>
                    <thead><tr><th>Wallet</th><th>Bid</th><th>Refund</th><th>Allocation</th></tr></thead>
                    <tbody>
                      {p.fixture.map((f) => (
                        <tr key={f.wallet}>
                          <td data-label="Wallet">{f.wallet.slice(0, 8)}…{f.wallet.slice(-4)}</td>
                          <td data-label="Bid">{f.bid}</td>
                          <td data-label="Refund">{f.refund}</td>
                          <td data-label="Allocation">{f.allocation}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </details>
            )}
            {p.missing && p.missing.length > 0 && (
              <p className="tiny" style={{ marginTop: 10, color: "var(--ink-3)", fontFamily: "var(--mono)", fontSize: 10.5 }}>
                Gaps: {p.missing.join(" · ")}
              </p>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}

function failed(clearing?: bigint) {
  // a failed auction never sets a clearing price
  return clearing === undefined || clearing === 0n;
}
