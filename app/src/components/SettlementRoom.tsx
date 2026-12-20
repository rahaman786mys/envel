"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useReadContract } from "wagmi";
import { SealedEnvelope } from "./SealedEnvelope";
import { auctionAbi } from "@/lib/config";
import {
  AUCTIONS,
  AUCTION_STATE_META,
  CATEGORY_META,
  FLAGSHIP_COMPLETED_AUCTION_ID,
  addressUrl,
  auctionState,
  byAddress,
  byId,
  formatUnits6,
  phaseDetail,
  phaseLabel,
  txUrl,
  type AuctionEvidence,
} from "@/lib/evidence";
import { formatSchedule, formatUtcDate, parseDurationSeconds, shortAddress, shortHash } from "@/lib/format";
import { capsFor } from "@/lib/versions";
import { PrivacyTable } from "./sections";

const ADDRESS_RE = /^0x[0-9a-fA-F]{40}$/;
const FLAGSHIP = byId(FLAGSHIP_COMPLETED_AUCTION_ID)!;
const DEFAULT_ADDRESS = FLAGSHIP.address;

const fmt6 = (raw?: string) => formatUnits6(raw) ?? "Not recorded";

function documentedBidCount(a: AuctionEvidence): string {
  const n = a.transactions.filter((t) => t.label.startsWith("sealed bid")).length;
  if (n > 0) return String(n);
  if (a.category === "LIVE_AUCTION") return "No bid transactions published yet";
  return "Not recorded";
}


function recordStatus(a: AuctionEvidence): { label: string; tone: string } {
  const s = auctionState(a);
  return { label: AUCTION_STATE_META[s].label, tone: s === "SETTLED" ? "pchip--gold" : s === "FAILED" ? "pchip--wax" : "pchip--green" };
}

export function SettlementRoom() {
  const [selected, setSelected] = useState<string>(DEFAULT_ADDRESS);
  const record = byAddress(selected);
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    const q = new URLSearchParams(window.location.search).get("a");
    if (q && ADDRESS_RE.test(q.trim())) setSelected(q.trim());
    setHydrated(true);
  }, []);

  function choose(address: string) {
    if (!ADDRESS_RE.test(address)) return;
    setSelected(address);
    try {
      const url = new URL(window.location.href);
      if (address.toLowerCase() === DEFAULT_ADDRESS.toLowerCase()) url.searchParams.delete("a");
      else url.searchParams.set("a", address);
      window.history.replaceState(null, "", url.toString());
    } catch {
      /* history unavailable */
    }
  }

  const a = { address: selected as `0x${string}`, abi: auctionAbi } as const;
  const { data: phase, isError } = useReadContract({ ...a, functionName: "phase" });
  const { data: bidCount } = useReadContract({ ...a, functionName: "bidCount" });
  const { data: clearing } = useReadContract({ ...a, functionName: "clearingPrice" });
  const { data: reserve } = useReadContract({ ...a, functionName: "reservePrice" });
  const { data: cap } = useReadContract({ ...a, functionName: "walletCap" });
  const { data: settled } = useReadContract({ ...a, functionName: "settled" });
  const { data: failed } = useReadContract({ ...a, functionName: "failed" });
  const { data: closeTime } = useReadContract({ ...a, functionName: "closeTime" });

  const unknown = !record;
  const isCompleted = record?.category === "COMPLETED_AUCTION";
  const isLive = record?.category === "LIVE_AUCTION";
  const caps = capsFor(record?.version);

  /* ----- status ----- */
  const phaseNum = phase !== undefined ? Number(phase) : undefined;
  const liveSettled = settled === true || phaseNum === 3;
  const liveFailed = failed === true || phaseNum === 4;
  const status = (() => {
    if (record && isCompleted) return recordStatus(record);
    if (unknown) {
      if (isError) return { label: "Status unavailable", tone: "" };
      if (phaseNum === undefined) return { label: "Reading status…", tone: "" };
      return liveFailed
        ? { label: "Failed — refunds", tone: "pchip--wax" }
        : liveSettled
          ? { label: "Settled", tone: "pchip--gold" }
          : { label: phaseLabel(phaseNum) ?? "Unknown", tone: "pchip--green" };
    }
    if (liveFailed) return { label: "Failed — refunds", tone: "pchip--wax" };
    if (liveSettled) return { label: AUCTION_STATE_META.SETTLED.label, tone: "pchip--gold" };
    if (phaseNum === undefined) return { label: isError ? "Status unavailable" : "Reading status…", tone: "" };
    return { label: phaseLabel(phaseNum) ?? "Unknown", tone: "pchip--green" };
  })();

  /* ----- facts ----- */
  const closeSeconds = closeTime !== undefined ? Number(closeTime) : record?.parameters.closeTime;
  const closeLabel = closeSeconds !== undefined ? formatUtcDate(closeSeconds) : "Not recorded";
  const reserveLabel =
    reserve !== undefined ? fmt6(reserve.toString()) : record?.parameters.reservePriceRaw ? fmt6(record.parameters.reservePriceRaw) : undefined;
  const capSupported = caps ? caps.walletCap : true;
  const capLabel = !capSupported ? "None" : cap?.toString() ?? record?.parameters.walletCap ?? undefined;

  const bidDisplay = isCompleted && record
    ? documentedBidCount(record)
    : bidCount !== undefined
      ? bidCount.toString()
      : isError
        ? "unavailable"
        : "…";

  const clearingDisplay = (() => {
    if (isCompleted && record) {
      if (record.settlement.failed) return "No sale";
      return record.settlement.settled ? `${fmt6(record.settlement.clearingPriceRaw)} cUSDC` : "Pending";
    }
    if (liveFailed) return "No sale";
    if (liveSettled) {
      if (clearing !== undefined) return `${fmt6(clearing.toString())} cUSDC`;
      return record?.settlement.clearingPriceRaw ? `${fmt6(record.settlement.clearingPriceRaw)} cUSDC` : "Settled";
    }
    if (phaseNum === 2) return "Reveal requested · awaiting settlement";
    return "Sealed until reveal";
  })();

  const vesting = record?.parameters.vesting;
  const vestLabel = vesting
    ? `${vesting.start} · ${formatSchedule(parseDurationSeconds(vesting.cliff), parseDurationSeconds(vesting.duration))}`
    : caps
      ? "None in this version"
      : "—";

  const title = record?.title ?? "Undocumented address";
  const description = record?.description
    ? record.description
    : hydrated
      ? "This address is not one of the documented auctions in the deployment record. Only the public on-chain view is shown; nothing is substituted for it."
      : "Reading the selected record…";

  /* ----- capability rows ----- */
  const capabilityRows: [string, boolean, string][] = [
    ["Encrypted requested quantity", caps?.quantity ?? false, "commitQuantity() input, verified against the auction contract"],
    ["Wallet cap applied inside FHE", caps?.walletCap ?? false, "min(quantity, walletCap) — the cap is public, the allocation is encrypted"],
    ["Confidential linear vesting", caps?.vesting ?? false, "encrypted allocation, claimed and claimable amounts, repeatable private claims"],
  ];

  /* ----- timeline (record-specific, never a generic completed list) ----- */
  function TimelineCompleted({ r }: { r: AuctionEvidence }) {
    const c = capsFor(r.version)!;
    const txs = r.transactions;
    const reveal = r.settlement.requestRevealTx;
    const settle = r.settlement.settleTx;
    const claimCount = txs.filter((t) => t.label.startsWith("claim")).length;
    const bidCountDoc = txs.filter((t) => t.label.startsWith("sealed bid")).length;
    const rows: { title: string; body: React.ReactNode }[] = [
      {
        title: "Rules fixed at deployment",
        body: (
          <>
            Reserve {r.parameters.reservePriceRaw ? fmt6(r.parameters.reservePriceRaw) : "not recorded"} cUSDC · wallet cap{" "}
            {c.walletCap ? `${r.parameters.walletCap ?? "not recorded"} tokens` : "not part of this version"} ·{" "}
            {c.vesting && r.parameters.vesting
              ? `vesting ${r.parameters.vesting.start} · ${formatSchedule(parseDurationSeconds(r.parameters.vesting.cliff), parseDurationSeconds(r.parameters.vesting.duration))}`
              : "no vesting"}
            .
          </>
        ),
      },
      {
        title: c.quantity ? "Encrypted price and quantity sealed" : "Encrypted bid price sealed",
        body: `${bidCountDoc} documented public bid transaction${bidCountDoc === 1 ? "" : "s"}. ${c.quantity ? "Each bid is two encrypted inputs, each verified against the auction contract." : "v1 has no quantity input."}`,
      },
      {
        title: "FHE ranking completed",
        body: "Constant circuit: encrypted comparison, encrypted top three and encrypted leader indices. No bid was decrypted to rank it.",
      },
      {
        title: "Only b3 made publicly decryptable",
        body: reveal ? (
          <>
            requestReveal() · <a className="r5-txlink" href={txUrl(reveal)} target="_blank" rel="noreferrer">{shortHash(reveal, 12, 8)} ↗</a>
          </>
        ) : (
          "requestReveal() opens exactly one stored handle; no transaction hash is recorded for this deployment."
        ),
      },
      {
        title: "KMS proof verified on chain",
        body: settle ? (
          <>
            settle() · <a className="r5-txlink" href={txUrl(settle)} target="_blank" rel="noreferrer">{shortHash(settle, 12, 8)} ↗</a>
          </>
        ) : (
          "No settle transaction hash is recorded for this deployment."
        ),
      },
      {
        title: "Settlement completed",
        body: r.settlement.failed
          ? "Fewer than three valid bids: the sale failed and every bidder is fully refunded."
          : `Clearing price fixed at ${fmt6(r.settlement.clearingPriceRaw)} cUSDC; seller proceeds are 3 × that price.`,
      },
      {
        title: "Winner-blind claims",
        body: `${claimCount} documented claim transaction${claimCount === 1 ? "" : "s"}. The same call and events apply to winners and losers; only the bidder can decrypt the result.`,
      },
    ];
    if (c.vesting) {
      rows.push({
        title: "Confidential vesting claims",
        body: "Vested and claimable amounts are computed in FHE over the encrypted allocation; repeated private claims stop at fullyClaimed. No delivery token exists in this MVP.",
      });
    }
    return (
      <ol className="r5-tl">
        {rows.map((row, i) => (
          <li key={row.title} className="is-done">
            <span className="r5-tl-n">{String(i + 1).padStart(2, "0")}</span>
            <div>
              <div className="r5-tl-t">{row.title}<em>Complete</em></div>
              <p>{row.body}</p>
            </div>
          </li>
        ))}
      </ol>
    );
  }

  function TimelineLive() {
    const stages: { title: string; body: string; state: "done" | "current" | "pending" }[] = [
      {
        title: "Rules fixed at deployment",
        body: `Reserve ${reserveLabel ?? "…"} cUSDC · wallet cap ${capLabel ?? "…"} tokens · vesting ${vestLabel}. The contract is immutable.`,
        state: "done",
      },
      {
        title: "Encrypted bids accepted",
        body: `${bidDisplay} sealed bid${bidDisplay === "1" ? "" : "s"} on chain so far. Price${caps?.quantity ? " and requested quantity are" : " is"} encrypted in the bidder's browser.`,
        state: phaseNum === 0 ? "current" : phaseNum !== undefined && phaseNum > 0 ? "done" : "pending",
      },
      {
        title: "Auction closes",
        body: `After ${closeLabel} the contract rejects new bids. Closing does not reveal any bid.`,
        state: phaseNum === undefined ? "pending" : phaseNum >= 1 ? "done" : "pending",
      },
      {
        title: "requestReveal(): only b3",
        body: "Makes exactly one stored handle publicly decryptable. Individual bid prices and quantities stay encrypted.",
        state: phaseNum === undefined ? "pending" : phaseNum >= 2 ? "done" : phaseNum === 1 ? "current" : "pending",
      },
      {
        title: "settle(): KMS proof verified",
        body: "The settlement call verifies the KMS decryption proof on chain and fixes the public clearing price. Source verification (Sourcify) is a separate check.",
        state: phaseNum === undefined ? "pending" : phaseNum >= 3 ? "done" : phaseNum === 2 ? "current" : "pending",
      },
      {
        title: "Private claims and vesting",
        body: caps?.vesting
          ? "Bidders claim winner-blind and decrypt only their own allocation, refund and vesting position. No settlement transactions exist yet for this auction."
          : "Bidders claim winner-blind and decrypt only their own outcome. No settlement transactions exist yet for this auction.",
        state: phaseNum !== undefined && phaseNum >= 3 ? "current" : "pending",
      },
    ];
    return (
      <ol className="r5-tl">
        {stages.map((s, i) => (
          <li key={s.title} className={`is-${s.state}`}>
            <span className="r5-tl-n">{String(i + 1).padStart(2, "0")}</span>
            <div>
              <div className="r5-tl-t">
                {s.title}
                <em>{s.state === "done" ? "Complete" : s.state === "current" ? "Current stage" : "Pending"}</em>
              </div>
              <p>{s.body}</p>
            </div>
          </li>
        ))}
      </ol>
    );
  }

  const txRefs: { label: string; hash?: string }[] = record
    ? [
        { label: "requestReveal transaction", hash: record.settlement.requestRevealTx },
        { label: "settle transaction (KMS proof)", hash: record.settlement.settleTx },
      ]
    : [];
  const extraTxs = record && isCompleted ? record.transactions.filter((t) => t.hash !== record.settlement.requestRevealTx && t.hash !== record.settlement.settleTx) : [];

  return (
    <div className="r5-settle">
      <div className="r5-settle-tools">
        <label className="r5-settle-pick">
          <span>Selected auction</span>
          <select
            value={record ? record.id : ""}
            onChange={(e) => {
              const next = byId(e.target.value);
              if (next) choose(next.address);
            }}
            aria-label="Selected auction record"
          >
            {unknown && <option value="">Undocumented address</option>}
            {AUCTIONS.map((x) => (
              <option key={x.id} value={x.id}>
                {x.title} — {x.version.toUpperCase()} · {x.category === "LIVE_AUCTION" ? "live" : AUCTION_STATE_META[auctionState(x)].label.toLowerCase()}
              </option>
            ))}
          </select>
        </label>
        <div className="r5-settle-quick" role="group" aria-label="Switch documented auction">
          {AUCTIONS.map((x) => (
            <button
              key={x.id}
              type="button"
              className={`r5-settle-chip ${record?.id === x.id ? "on" : ""}`}
              aria-pressed={record?.id === x.id}
              onClick={() => choose(x.address)}
            >
              {x.version.toUpperCase()} · {x.category === "LIVE_AUCTION" ? "Judge" : x.title.replace(/^v\d · /, "")}
            </button>
          ))}
        </div>
      </div>

      <div className={`r5-settle-summary ${unknown ? "is-unknown" : ""}`}>
        <div className="r5-settle-summary-main">
          <div className="r5-settle-chips">
            <span className={`pchip ${record ? CATEGORY_META[record.category].tone : "pchip--wax"}`}>
              {record ? CATEGORY_META[record.category].label : "Undocumented address"}
            </span>
            <span className={`pchip ${status.tone}`}>{status.label}</span>
            {record && <span className="pchip">Version {record.version.toUpperCase()}</span>}
            <span className="pchip">BNB testnet · chain 97</span>
          </div>
          <p className="r5-settle-statusnote">{phaseDetail(phaseNum) ?? (record ? AUCTION_STATE_META[auctionState(record)].description : "No documented record for this address. The live phase is read from the contract when available.")}</p>
          <h2 className="r5-settle-title">{title}</h2>
          <p className="r5-settle-desc">{description}</p>
          <div className="r5-settle-addr">
            <code>{selected}</code>
            <a href={addressUrl(selected)} target="_blank" rel="noreferrer">BscScan ↗</a>
          </div>
        </div>
        <div className="r5-settle-summary-side">
          <div className="r5-settle-env" aria-hidden="true">
            <SealedEnvelope tone={isCompleted ? "charcoal" : "ivory"} size={164} />
          </div>
          <div className="r5-settle-actions">
            {record && (
              <>
                <Link className="pbtn pbtn--wax r5-btn" href={`/passport/?a=${record.address}`}>
                  Open Passport
                </Link>
                <Link className="pbtn pbtn--ghost r5-btn" href={`/app/?a=${record.address}`}>
                  {isCompleted ? "Investor cockpit" : "Open in cockpit"}
                </Link>
              </>
            )}
            {!record && (
              <button type="button" className="pbtn pbtn--ink r5-btn" onClick={() => choose(DEFAULT_ADDRESS)}>
                Open flagship completed record
              </button>
            )}
          </div>
        </div>
      </div>

      <div className="r5-stats r5-stats--settle">
        <div className="r5-stat">
          <div className="r5-stat-k">Public bid count</div>
          <div className="r5-stat-v r5-tnum r5-stat-v--word">{bidDisplay}</div>
          <div className="r5-stat-s">{isCompleted ? "documented sealed-bid transactions" : "read from chain where the RPC answers"}</div>
        </div>
        <div className="r5-stat">
          <div className="r5-stat-k">Reserve{capSupported ? " / wallet cap" : ""}</div>
          <div className="r5-stat-v r5-tnum r5-stat-v--word">
            {reserveLabel ? `${reserveLabel} cUSDC` : "…"}
            {capSupported && capLabel ? ` / ${capLabel} tokens` : ""}
          </div>
          <div className="r5-stat-s">{capSupported ? "public rules; the cap is enforced inside FHE" : "this version has no wallet cap"}</div>
        </div>
        <div className="r5-stat">
          <div className="r5-stat-k">Clearing price</div>
          <div className={`r5-stat-v r5-tnum r5-stat-v--word ${isCompleted || liveSettled ? "r5-stat-gold" : ""}`}>{clearingDisplay}</div>
          <div className="r5-stat-s">{isCompleted ? "the only bid-derived value made public" : liveSettled ? "public once settled" : phaseNum === 2 ? "publicly decryptable after reveal · settlement pending" : "no price is recorded before settlement"}</div>
        </div>
        <div className="r5-stat">
          <div className="r5-stat-k">Closing time</div>
          <div className="r5-stat-v r5-stat-v--word r5-stat-v--date">{closeLabel}</div>
          <div className="r5-stat-s">{isCompleted ? "documented close time" : "contract-enforced close"}</div>
        </div>
      </div>

      <div className="r5-settle-cols">
        <section className="r5-settle-card" aria-label="Lifecycle of the selected auction">
          <div className="r5-settle-cardhead">
            <div>
              <div className="r5-eyebrow">Lifecycle</div>
              <h3>{isCompleted ? "How this auction settled" : unknown ? "Public on-chain status" : "Where this auction stands"}</h3>
            </div>
          </div>
          {record && isCompleted ? (
            <TimelineCompleted r={record} />
          ) : (
            <TimelineLive />
          )}
          {unknown && (
            <p className="r5-note">
              No deployment record matches this address, so no lifecycle narrative, clearing price or transaction list is
              invented for it. Public reads above come straight from the BSC testnet RPC and may be unavailable.
            </p>
          )}
        </section>

        <aside className="r5-settle-side">
          <section className="r5-settle-card" aria-label="Capabilities for this version">
            <div className="r5-eyebrow">Version capabilities</div>
            <h3>{record ? `${record.version.toUpperCase()} · what ships in this contract` : "Not recorded"}</h3>
            {record && caps ? (
              <>
                <ul className="r5-cap-list">
                  {capabilityRows.map(([name, supported, note]) => (
                    <li key={name} className={supported ? "is-on" : "is-off"}>
                      <span className="r5-cap-mark" aria-hidden="true">{supported ? "✓" : "—"}</span>
                      <div>
                        <b>{name} <em>{supported ? "Included" : "Not in this version"}</em></b>
                        <p>{note}</p>
                      </div>
                    </li>
                  ))}
                </ul>
                <dl className="r5-kv r5-kv--tight">
                  <div><dt>Vesting</dt><dd>{vestLabel}</dd></div>
                  <div><dt>Evidence last checked</dt><dd>{record.lastChecked ?? "Not recorded"}</dd></div>
                </dl>
              </>
            ) : (
              <p className="r5-note">Capabilities are only listed for deployments in the record.</p>
            )}
          </section>

          <section className="r5-settle-card" aria-label="Public transaction references">
            <div className="r5-eyebrow">Receipt · public transaction references</div>
            <h3>{record ? shortAddress(record.address, 10, 6) : "Undocumented"}</h3>
            {txRefs.length > 0 && txRefs.some((t) => t.hash) && (
              <div className="r5-txrefs">
                {txRefs.map((t) => (
                  <div className="r5-txrefrow" key={t.label}>
                    <span>{t.label}</span>
                    {t.hash ? (
                      <a href={txUrl(t.hash)} target="_blank" rel="noreferrer" className="mono">{shortHash(t.hash, 12, 8)} ↗</a>
                    ) : (
                      <em>Not recorded</em>
                    )}
                  </div>
                ))}
              </div>
            )}
            {record && !isCompleted && (
              <p className="r5-note">
                {txRefs.some((t) => t.hash)
                  ? "These hashes are documented public records."
                  : "No settlement transaction exists yet — this auction is still open. Once it closes, requestReveal and settle appear here; live bid transactions are visible on BscScan."}
              </p>
            )}
            {!record && <p className="r5-note">No documented transaction hashes exist for an undocumented address.</p>}
            {extraTxs.length > 0 && (
              <details className="r5-txdetails">
                <summary>All {record!.transactions.length} documented transactions</summary>
                <div className="r5-txlist">
                  {extraTxs.map((t, i) => (
                    <div key={`${t.hash}-${i}`} className="r5-txrow">
                      <span>{t.label}</span>
                      <a className="mono" href={txUrl(t.hash)} target="_blank" rel="noreferrer">{shortHash(t.hash, 10, 6)} ↗</a>
                    </div>
                  ))}
                </div>
              </details>
            )}
            <div className="r5-settle-cardlinks">
              <a href={addressUrl(selected)} target="_blank" rel="noreferrer">Contract on BscScan ↗</a>
              <a href="https://github.com/rahaman786mys/envel/blob/main/contracts/deployments/97.json" target="_blank" rel="noreferrer">Deployment record 97.json ↗</a>
            </div>
            <div className="r5-verify-split">
              <div>
                <span>Source verification (Sourcify)</span>
                <b>{record ? (record.sourceVerification === "verified" ? "✓ Verified — creation + runtime" : "Not yet verified") : "Not recorded"}</b>
              </div>
              <div>
                <span>KMS settlement proof</span>
                <b>{record?.settlement.settleTx ? "✓ Settle transaction recorded" : "Not available before settlement"}</b>
              </div>
            </div>
            <p className="r5-note">These are two different checks. Neither is a security audit.</p>
          </section>
        </aside>
      </div>

      {record?.fixture && record.fixture.length > 0 && (
        <details className="fixture r5-fixture">
          <summary>Owner-disclosed test fixture — not protocol output</summary>
          <p className="small">
            These values were disclosed voluntarily by the test participants for reconciliation. They are not public
            decryption outputs and are excluded from Judge Mode, the Glass Vault, the Passport and promotional material.
          </p>
          <div className="rtable" style={{ marginTop: 8 }}>
            <table>
              <thead><tr><th>Wallet</th><th>Bid</th><th>Refund</th><th>Allocation</th></tr></thead>
              <tbody>
                {record.fixture.map((f, i) => (
                  <tr key={`${f.wallet}-${i}`}>
                    <td data-label="Wallet">{f.wallet}</td>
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

      <div className="mt-4">
        <div className="sec-head r5-settle-sechead">
          <div className="r5-eyebrow">Privacy</div>
          <h2 className="h-display h-3">Who can decrypt what.</h2>
          <p>Only permissions implemented by the contract ACL are listed. Optional auditor access is never enabled by default.</p>
        </div>
        <PrivacyTable />
      </div>
    </div>
  );
}
