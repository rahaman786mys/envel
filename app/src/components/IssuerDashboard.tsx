"use client";

import Link from "next/link";
import { useRef, useState } from "react";
import { useAccount, useReadContract } from "wagmi";
import { AUCTION_ADDRESS, auctionAbi } from "@/lib/config";
import { addressUrl, formatUnits6, liveAuction, phaseLabel } from "@/lib/evidence";
import { formatCliff, formatDurationWords, formatSchedule, formatTokenAmount, formatUtcDate, parseDurationSeconds, shortAddress } from "@/lib/format";
import { capsFor } from "@/lib/versions";

type StudioTab = "overview" | "lifecycle" | "config";

const TABS: { id: StudioTab; label: string; hint: string }[] = [
  { id: "overview", label: "Overview", hint: "Public status and aggregates" },
  { id: "lifecycle", label: "Lifecycle", hint: "Stages and timing" },
  { id: "config", label: "Configuration preview", hint: "Prototype form" },
];

const fmt = (v?: bigint) => (v === undefined ? "…" : formatTokenAmount(v, 6, 2));

export function IssuerDashboard() {
  const { address } = useAccount();
  const live = liveAuction();
  const liveVerified = live.sourceVerification === "verified";
  const caps = capsFor(live.version);
  const reserveDoc = formatUnits6(live.parameters.reservePriceRaw);
  const closeDoc = live.parameters.closeTime ? formatUtcDate(live.parameters.closeTime) : "Not recorded";

  const a = { address: AUCTION_ADDRESS, abi: auctionAbi } as const;
  const { data: phase } = useReadContract({ ...a, functionName: "phase" });
  const { data: bidCount } = useReadContract({ ...a, functionName: "bidCount" });
  const { data: reserve } = useReadContract({ ...a, functionName: "reservePrice" });
  const { data: cap } = useReadContract({ ...a, functionName: "walletCap" });
  const { data: vestStart } = useReadContract({ ...a, functionName: "vestingStart" });
  const { data: cliff } = useReadContract({ ...a, functionName: "cliffDuration" });
  const { data: vestDur } = useReadContract({ ...a, functionName: "vestingDuration" });
  const { data: clearing } = useReadContract({ ...a, functionName: "clearingPrice" });
  const { data: settled } = useReadContract({ ...a, functionName: "settled" });
  const { data: failed } = useReadContract({ ...a, functionName: "failed" });
  const { data: closeTime } = useReadContract({ ...a, functionName: "closeTime" });

  const [tab, setTab] = useState<StudioTab>("overview");
  const tabRefs = useRef<Record<string, HTMLButtonElement | null>>({});

  const phaseNum = phase !== undefined ? Number(phase) : undefined;
  const phaseName = phaseLabel(phase) ?? "Reading status…";
  const closeLabel = closeTime !== undefined ? formatUtcDate(Number(closeTime)) : closeDoc;
  const reserveLabel = reserve !== undefined ? fmt(reserve) : (reserveDoc ?? "…");
  const capLabel = cap !== undefined ? cap.toString() : (live.parameters.walletCap ?? "…");
  const cliffS = cliff !== undefined ? Number(cliff) : parseDurationSeconds(live.parameters.vesting?.cliff);
  const durS = vestDur !== undefined ? Number(vestDur) : parseDurationSeconds(live.parameters.vesting?.duration);
  const cliffLabel = formatCliff(cliffS);
  const durLabel = durS !== undefined ? formatDurationWords(durS) : "Not available";
  const vestStartLabel = vestStart !== undefined && Number(vestStart) > 0 ? formatUtcDate(Number(vestStart)) : live.parameters.vesting?.start ?? "at close";
  const priceLabel = settled && !failed && clearing !== undefined
    ? `${fmt(clearing)} cUSDC`
    : failed
      ? "No sale"
      : phaseNum === 2
        ? "Reveal requested · awaiting settlement"
        : phaseNum === undefined || phaseNum <= 1
          ? "Sealed until reveal"
          : "Status unavailable";
  const proceeds = settled && !failed && clearing !== undefined ? `${formatTokenAmount(clearing * 3n, 6, 2)} cUSDC` : "—";
  const revealCount = phaseNum !== undefined && phaseNum >= 2 ? "1" : "0";

  const onTabKey = (e: React.KeyboardEvent) => {
    const idx = TABS.findIndex((t) => t.id === tab);
    let nextIdx = -1;
    if (e.key === "ArrowRight") nextIdx = (idx + 1) % TABS.length;
    else if (e.key === "ArrowLeft") nextIdx = (idx - 1 + TABS.length) % TABS.length;
    else if (e.key === "Home") nextIdx = 0;
    else if (e.key === "End") nextIdx = TABS.length - 1;
    if (nextIdx < 0) return;
    e.preventDefault();
    const next = TABS[nextIdx].id;
    setTab(next);
    tabRefs.current[next]?.focus();
  };

  const stages: { n: string; title: string; body: string; state: "done" | "current" | "pending" }[] = [
    {
      n: "01",
      title: "Rules fixed at deployment",
      body: `Reserve ${reserveLabel} cUSDC · wallet cap ${capLabel} tokens · ${caps?.vesting ? "30-day vesting from close" : "no vesting"} · immutable contract (no owner, pause or upgrade).`,
      state: "done",
    },
    {
      n: "02",
      title: "Encrypted bids sealed",
      body:
        bidCount !== undefined
          ? `${bidCount.toString()} sealed so far. Price${caps?.quantity ? " and requested quantity are" : " is"} encrypted in the bidder's browser; the contract stores ciphertext handles only.`
          : "Price and requested quantity are encrypted in the bidder's browser; the contract stores ciphertext handles only.",
      state: phaseNum === 0 ? "current" : phaseNum !== undefined && phaseNum > 0 ? "done" : "pending",
    },
    {
      n: "03",
      title: "Auction closes",
      body: `Bids are rejected by the contract after ${closeLabel}.`,
      state: phaseNum === undefined ? "pending" : phaseNum >= 1 ? "done" : "current",
    },
    {
      n: "04",
      title: "One handle revealed: b3",
      body: "requestReveal() makes exactly one stored handle publicly decryptable. Every bid price and quantity stays encrypted.",
      state: phaseNum === undefined ? "pending" : phaseNum >= 2 ? "done" : phaseNum === 1 ? "current" : "pending",
    },
    {
      n: "05",
      title: "KMS proof verified in settle()",
      body: "settle() checks the KMS decryption proof on chain and fixes one public clearing price. Source verification (Sourcify) is a separate check.",
      state: phaseNum === undefined ? "pending" : phaseNum >= 3 ? "done" : phaseNum === 2 ? "current" : "pending",
    },
    {
      n: "06",
      title: "Private claims and vesting",
      body: caps?.vesting
        ? "Each bidder claims winner-blind, then decrypts only their own allocation, refund and vesting balance with their wallet."
        : "Each bidder claims winner-blind and decrypts only their own outcome with their wallet.",
      state: phaseNum !== undefined && phaseNum >= 3 ? "current" : "pending",
    },
  ];

  return (
    <div className="r5-studio">
      <div className="r5-studio-tabs" role="tablist" aria-label="Launch Studio sections" onKeyDown={onTabKey}>
        {TABS.map((t) => (
          <button
            key={t.id}
            ref={(el) => {
              tabRefs.current[t.id] = el;
            }}
            type="button"
            role="tab"
            id={`studio-tab-${t.id}`}
            aria-selected={tab === t.id}
            aria-controls={`studio-panel-${t.id}`}
            tabIndex={tab === t.id ? 0 : -1}
            className={`r5-studio-tab ${tab === t.id ? "on" : ""}`}
            onClick={() => setTab(t.id)}
          >
            <b>{t.label}</b>
            <em>{t.hint}</em>
          </button>
        ))}
      </div>

      {tab === "overview" && (
        <div className="r5-studio-panel r5-dash" role="tabpanel" id="studio-panel-overview" aria-labelledby="studio-tab-overview">
          <div className="r5-dash-head">
            <div>
              <div className="r5-eyebrow">Issuer view · current auction</div>
              <h2 className="r5-dash-title">LUMEN GENESIS</h2>
              <div className="r5-dash-addr">
                {shortAddress(AUCTION_ADDRESS, 10, 6)} · BNB Smart Chain Testnet 97 ·{" "}
                <a href={addressUrl(AUCTION_ADDRESS)} target="_blank" rel="noreferrer">BscScan ↗</a>
              </div>
            </div>
            <div className="r5-dash-phase">
              <span className={`pchip ${phaseNum === 0 ? "pchip--green" : "pchip--gold"}`}>
                <i className="r5-dot" aria-hidden="true" /> {phaseName}
              </span>
              <span className="r5-dash-close">Closes {closeLabel}</span>
            </div>
          </div>

          <div className="r5-stats r5-stats--studio">
            <div className="r5-stat">
              <div className="r5-stat-k">Encrypted bids</div>
              <div className="r5-stat-v r5-tnum">{bidCount?.toString() ?? "…"}</div>
              <div className="r5-stat-s">price{caps?.quantity ? " and quantity" : ""} sealed per wallet</div>
            </div>
            <div className="r5-stat">
              <div className="r5-stat-k">Public reveals</div>
              <div className="r5-stat-v r5-tnum">{revealCount}</div>
              <div className="r5-stat-s">b3 only, after requestReveal()</div>
            </div>
            <div className="r5-stat">
              <div className="r5-stat-k">Winner list</div>
              <div className="r5-stat-v r5-stat-v--word">Not published</div>
              <div className="r5-stat-s">wallet activity remains public</div>
            </div>
            <div className="r5-stat">
              <div className="r5-stat-k">Clearing price</div>
              <div className="r5-stat-v r5-stat-gold r5-tnum r5-stat-v--word">{priceLabel}</div>
              <div className="r5-stat-s">{settled && !failed ? "KMS proof verified on chain" : phaseNum === 2 ? "clearing price publicly decryptable · settlement pending" : "Sealed until reveal · finalized at settlement"}</div>
            </div>
          </div>

          <div className="r5-dash-cols">
            <section className="r5-dash-card" aria-label="Public parameters">
              <h3>Parameters anyone can read</h3>
              <dl className="r5-kv">
                <div><dt>Network</dt><dd>BNB Smart Chain Testnet · chain 97</dd></div>
                <div><dt>Reserve price</dt><dd className="r5-tnum">{reserveLabel} cUSDC</dd></div>
                <div><dt>Wallet cap</dt><dd className="r5-tnum">{capLabel} tokens · enforced inside FHE at claim</dd></div>
                <div><dt>Closing time</dt><dd className="r5-tnum">{closeLabel}</dd></div>
                <div><dt>Vesting start</dt><dd>{vestStartLabel}</dd></div>
                <div><dt>Cliff / duration</dt><dd>{formatSchedule(cliffS, durS)}</dd></div>
                <div><dt>Seller proceeds (3 × clearing)</dt><dd className="r5-tnum">{proceeds}</dd></div>
                <div><dt>Source verification</dt><dd>{liveVerified ? "Sourcify ✓ (creation + runtime)" : "Not yet verified on Sourcify"} — separate from KMS proof</dd></div>
              </dl>
            </section>

            <section className="r5-dash-card" aria-label="What the issuer can and cannot see">
              <h3>What the issuer sees</h3>
              <ul className="r5-dash-list">
                <li><b>Public:</b> rules, addresses, timing, bid count, wrap activity, and the clearing price once settlement is recorded.</li>
                <li><b>Encrypted:</b> individual bid prices, requested quantities, refunds, allocations and vesting balances. The issuer dashboard never decrypts bidder data.</li>
                <li><b>Delivery:</b> the seller ACL grants access to winning allocations only where the contract implements it; there is no path to losing bids or bidder balances.</li>
              </ul>
              <p className="r5-dash-note">
                {address
                  ? `Wallet ${shortAddress(address, 6, 4)} is connected. No transaction is sent from this dashboard.`
                  : "No wallet connected — the dashboard is read-only and works without one. Connecting never decrypts bidder data."}
              </p>
              <div className="r5-dash-actions">
                <Link className="pbtn pbtn--ink r5-btn" href={`/settlement/?a=${AUCTION_ADDRESS}`}>
                  Open Settlement Room
                </Link>
                <Link className="pbtn pbtn--ghost r5-btn" href={`/app/?a=${AUCTION_ADDRESS}`}>
                  Investor Cockpit
                </Link>
                <a className="pbtn pbtn--ghost r5-btn" href={addressUrl(AUCTION_ADDRESS)} target="_blank" rel="noreferrer">
                  View contract ↗
                </a>
              </div>
            </section>
          </div>
        </div>
      )}

      {tab === "lifecycle" && (
        <div className="r5-studio-panel r5-dash" role="tabpanel" id="studio-panel-lifecycle" aria-labelledby="studio-tab-lifecycle">
          <div className="r5-studio-panelhead">
            <div className="r5-eyebrow">Lifecycle · LUMEN GENESIS</div>
            <h2 className="r5-dash-title">From sealed bids to a public clearing price.</h2>
            <p className="r5-panel-lead">
              One immutable contract walks through these stages. The current stage is read live from chain 97; nothing on
              this page advances it.
            </p>
          </div>
          <ol className="r5-lifecycle">
            {stages.map((s) => (
              <li key={s.n} className={`r5-life-stage is-${s.state}`}>
                <span className="r5-life-n">{s.n}</span>
                <div>
                  <div className="r5-life-t">
                    {s.title}
                    <em>{s.state === "done" ? "Complete" : s.state === "current" ? "Current stage" : "Pending"}</em>
                  </div>
                  <p>{s.body}</p>
                </div>
              </li>
            ))}
          </ol>
          <p className="r5-dash-note">
            The Judge Auction closes {closeLabel}, after the hackathon submission deadline. Total bids and qualifying
            bids are different counts: if fewer than three valid bids at or above the reserve exist at settlement, the
            sale settles as failed and bidders are entitled to full refunds (entitlement is not a completed transfer).
          </p>
        </div>
      )}

      {tab === "config" && (
        <div className="r5-studio-panel r5-dash" role="tabpanel" id="studio-panel-config" aria-labelledby="studio-tab-config">
          <div className="r5-studio-panelhead">
            <div className="r5-proto-badge">Prototype · not connected</div>
            <h2 className="r5-dash-title">Configuration preview</h2>
            <p className="r5-panel-lead">
              This is a product prototype, not a deployment form. Every field below is disabled and mirrors the immutable
              parameters already fixed in the deployed LUMEN GENESIS contract. Nothing here can create, edit or deploy a
              contract or send a transaction.
            </p>
          </div>
          <div className="r5-proto-form" aria-label="Prototype configuration preview — fields disabled">
            <div className="r5-proto-grid">
              <div className="field"><label>Launch name</label><input disabled value="Lumen Genesis" /></div>
              <div className="field"><label>Token symbol</label><input disabled value="$LUMEN" /></div>
              <div className="field"><label>Sale supply</label><input disabled value="3 allocation blocks" /></div>
              <div className="field"><label>Reserve price</label><input disabled value={`${reserveLabel} cUSDC`} /></div>
              <div className="field"><label>Wallet cap</label><input disabled value={`${capLabel} tokens`} /></div>
              <div className="field"><label>Required tier</label><input disabled value="0 (public)" /></div>
              <div className="field"><label>Closing time</label><input disabled value={closeLabel} /></div>
              <div className="field"><label>Vesting start</label><input disabled value={vestStartLabel} /></div>
              <div className="field"><label>Vesting cliff</label><input disabled value={cliffLabel} /></div>
              <div className="field"><label>Vesting duration</label><input disabled value={durLabel} /></div>
            </div>
            <button type="button" className="pbtn pbtn--ink r5-btn" disabled>
              Deploy launch — prototype, not connected
            </button>
            <div className="proto-note">
              Not connected: this screen does not create a contract. A real launch is deployed with{" "}
              <code>contracts/script/Deploy.s.sol</code> and recorded in <code>contracts/deployments/97.json</code>. Source
              verification and KMS settlement proof are separate checks.
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
