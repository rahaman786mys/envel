"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { SealedEnvelope } from "./SealedEnvelope";
import { FLAGSHIP_COMPLETED_AUCTION_ID, byId, formatUnits6, txUrl } from "@/lib/evidence";

type Scene = {
  id: number;
  kicker: string;
  title: string;
  caption: string;
  render: () => React.ReactNode;
};

const FLAGSHIP = byId(FLAGSHIP_COMPLETED_AUCTION_ID)!;
const REVEAL_TX = FLAGSHIP.settlement.requestRevealTx;
const SETTLE_TX = FLAGSHIP.settlement.settleTx;

export function GlassVault({ compact = false }: { compact?: boolean }) {
  const [step, setStep] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [reduced, setReduced] = useState(false);
  const [visible, setVisible] = useState(true);
  const [pageVisible, setPageVisible] = useState(true);
  const ref = useRef<HTMLDivElement | null>(null);

  const price = formatUnits6(FLAGSHIP.settlement.clearingPriceRaw) ?? "6.00";
  const bidCount = FLAGSHIP.transactions.filter((t) => t.label.startsWith("sealed bid")).length;
  const n = bidCount;

  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    setReduced(mq.matches);
    const on = () => setReduced(mq.matches);
    mq.addEventListener("change", on);
    return () => mq.removeEventListener("change", on);
  }, []);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const io = new IntersectionObserver((e) => setVisible(e[0]?.isIntersecting ?? true), { threshold: 0.2 });
    io.observe(el);
    return () => io.disconnect();
  }, []);

  useEffect(() => {
    const onVis = () => setPageVisible(!document.hidden);
    onVis();
    document.addEventListener("visibilitychange", onVis);
    return () => document.removeEventListener("visibilitychange", onVis);
  }, []);

  const scenes: Scene[] = useMemo(
    () => [
      {
        id: 0,
        kicker: "01 · Private demand",
        title: "Sealed bids arrive",
        caption: `${n} wallets sealed a price and a quantity on this completed auction. Addresses and timing are public; amounts and quantities stay encrypted.`,
        render: () => (
          <div className="r5-gv-envelopes">
            {Array.from({ length: Math.max(n, 3) }).map((_, i) => (
              <div className={`r5-gv-env r5-gv-env-${i}`} key={i}>
                <SealedEnvelope tone={i === 1 ? "ivory" : "charcoal"} size={i === 1 ? 160 : 132} />
                <span>Sealed bid {i + 1}</span>
              </div>
            ))}
            <div className="r5-gv-env-note">
              <b>Public:</b> a bid exists, from which address, at what time.
              <br />
              <b>Encrypted:</b> price and requested quantity.
            </div>
          </div>
        ),
      },
      {
        id: 1,
        kicker: "02 · Compute without revealing",
        title: "FHE ranks what it cannot read",
        caption:
          "Schematic of the documented contract steps, not a captured FHE trace. No individual bid is decrypted while the ranking and cap run.",
        render: () => (
          <div className="r5-gv-compute">
            <div className="r5-gv-col">
              <div className="r5-gv-col-k">Sealed inputs</div>
              <div className="r5-gv-chip">price · encrypted</div>
              <div className="r5-gv-chip">quantity · encrypted</div>
            </div>
            <div className="r5-gv-paths" aria-hidden="true">
              <svg viewBox="0 0 120 90" preserveAspectRatio="none">
                <path d="M2 24 C 40 24, 60 45, 118 45" fill="none" stroke="#c9a227" strokeWidth="1.4" />
                <path d="M2 68 C 40 68, 60 45, 118 45" fill="none" stroke="#c9a227" strokeWidth="1.4" />
                <path d="M2 45 H 118" fill="none" stroke="rgba(201,162,39,.45)" strokeWidth="1" strokeDasharray="3 4" />
              </svg>
            </div>
            <div className="r5-gv-col r5-gv-col--fhe">
              <div className="r5-gv-fhe">FHE</div>
              <div className="r5-gv-col-k">Compute without revealing</div>
              <ul>
                <li>Compare every sealed bid</li>
                <li>Keep an encrypted top three</li>
                <li>Apply the wallet cap to quantity</li>
              </ul>
            </div>
            <div className="r5-gv-paths r5-gv-paths--arrow" aria-hidden="true">
              <svg viewBox="0 0 60 90" preserveAspectRatio="none">
                <path d="M2 45 H 56" fill="none" stroke="#c9a227" strokeWidth="1.4" />
                <path d="M48 39 L 57 45 L 48 51" fill="none" stroke="#c9a227" strokeWidth="1.4" />
              </svg>
            </div>
            <div className="r5-gv-col">
              <div className="r5-gv-col-k">Still encrypted</div>
              <div className="r5-gv-chip">allocation</div>
              <div className="r5-gv-chip">refund</div>
            </div>
            <details className="r5-gv-tech">
              <summary>Technical view (contract operations)</summary>
              <p>
                FHE.gt comparisons · FHE.select encrypted top-3 · encrypted leader indices · min(quantity, walletCap) ·
                winner eq(index, l1|l2|l3). Constant circuit, no branch, no oracle. Schematic only.
              </p>
            </details>
          </div>
        ),
      },
      {
        id: 2,
        kicker: "03 · Selective disclosure",
        title: "One handle leaves the vault",
        caption:
          "requestReveal() makes exactly one stored handle publicly decryptable: b3. Every other sealed value stays encrypted.",
        render: () => (
          <div className="r5-gv-disclose">
            <div className="r5-gv-sealed">
              {["b1", "b2", "q", "allocation", "refund"].map((k, i) => (
                <div className="r5-gv-sealed-item" key={k}>
                  <SealedEnvelope tone={i % 2 ? "charcoal" : "ivory"} size={66} />
                  <span>{k} · sealed</span>
                </div>
              ))}
            </div>
            <div className="r5-gv-out">
              <div className="r5-gv-out-main">
                <span className="r5-gv-b3">b3</span>
                <span className="r5-gv-out-line" aria-hidden="true" />
                <div>
                  <b>Publicly decryptable</b>
                  <em>only this one handle</em>
                </div>
              </div>
              {REVEAL_TX && (
                <a className="r5-gv-txlink" href={txUrl(REVEAL_TX)} target="_blank" rel="noreferrer">
                  requestReveal transaction ↗
                </a>
              )}
            </div>
          </div>
        ),
      },
      {
        id: 3,
        kicker: "04 · The reveal",
        title: "One public clearing price",
        caption:
          "After requestReveal, the public decryption of b3 is obtained and its KMS proof is checked on-chain in settle(). Source verification (Sourcify) is a different check and is reported separately.",
        render: () => (
          <div className="r5-gv-reveal">
            <div className="r5-gv-receipt">
              <div className="r5-gv-receipt-top">
                <span>Public settlement receipt</span>
                <span>{FLAGSHIP.version.toUpperCase()} · BSC Testnet 97</span>
              </div>
              <div className="r5-gv-receipt-figure">
                {price}
                <small>cUSDC</small>
              </div>
              <div className="r5-gv-receipt-meta">
                Clearing price · {n} sealed bids · b3 revealed only
              </div>
              <div className="r5-gv-stamp" aria-label="Settled">
                SETTLED
              </div>
            </div>
            {SETTLE_TX && (
              <a className="r5-gv-txlink" href={txUrl(SETTLE_TX)} target="_blank" rel="noreferrer">
                settle transaction — KMS proof verified ↗
              </a>
            )}
          </div>
        ),
      },
      {
        id: 4,
        kicker: "05 · Public evidence",
        title: "What the record shows",
        caption: "Driven only by the published evidence record. No investor-specific outcome is shown in this replay.",
        render: () => (
          <div className="r5-gv-evidence-panel">
            <div className="r5-gv-evlists">
              <div>
                <div className="r5-gv-evk">Public</div>
                <ul>
                  <li>clearing price {price} cUSDC</li>
                  <li>{n} sealed bids · addresses and timing</li>
                  <li>contract rules (reserve, cap, vesting)</li>
                  <li>requestReveal and settle transactions</li>
                </ul>
              </div>
              <div>
                <div className="r5-gv-evk r5-gv-evk--protected">Protected</div>
                <ul>
                  <li>bid amounts and quantities</li>
                  <li>allocations (bidder&apos;s own; seller delivery access)</li>
                  <li>refunds and vesting balances (bidder only)</li>
                  <li>auditor access only if authorized</li>
                  <li>winner list — not published; wallet activity is public</li>
                </ul>
              </div>
            </div>
            <p className="r5-gv-caveat">
              Inference caveat: public wallet activity can let observers infer relationships or outcomes, especially in
              small auctions. Confidential, not anonymous.
            </p>
            <div className="r5-gv-evidence-actions">
              <Link className="r5-gv-act r5-gv-act--gold" href={`/passport/?a=${FLAGSHIP.address}`}>
                Open Passport
              </Link>
              <Link className="r5-gv-act" href="/settlement">
                View settlement
              </Link>
              {SETTLE_TX && (
                <a className="r5-gv-act" href={txUrl(SETTLE_TX)} target="_blank" rel="noreferrer">
                  Verify transaction ↗
                </a>
              )}
            </div>
          </div>
        ),
      },
    ],
    [n, price],
  );

  const last = scenes.length - 1;
  const next = useCallback(() => setStep((s) => Math.min(last, s + 1)), [last]);
  const prev = useCallback(() => setStep((s) => Math.max(0, s - 1)), [last]);

  useEffect(() => {
    if (step >= last) setPlaying(false);
  }, [step, last]);

  useEffect(() => {
    if (!playing || reduced || !visible || !pageVisible) return;
    const t = setInterval(() => {
      setStep((s) => (s >= last ? s : s + 1));
    }, 5000);
    return () => clearInterval(t);
  }, [playing, reduced, visible, pageVisible, last]);

  const onKey = (e: React.KeyboardEvent) => {
    const t = e.target as HTMLElement;
    if (t !== e.currentTarget && t.closest("button, a, summary, input, select, textarea")) return;
    if (e.key === "ArrowRight" || e.key === " ") {
      e.preventDefault();
      e.stopPropagation();
      next();
    }
    if (e.key === "ArrowLeft") {
      e.preventDefault();
      e.stopPropagation();
      prev();
    }
  };

  const scene = scenes[step];
  const replay = () => {
    setPlaying(false);
    setStep(0);
  };

  return (
    <div
      className={`glass-vault r5-vault ${compact ? "compact" : ""}`}
      ref={ref}
      role="group"
      aria-label="Glass Vault — historical replay of a completed auction"
      tabIndex={0}
      onKeyDown={onKey}
    >
      <div className="gv-head r5-gv-head">
        <span className="r5-gv-title">Glass Vault <i>/</i> Historical replay</span>
        <span className="r5-gv-disclaimer">
          Historical replay — explanatory animation of a completed auction. Not a live transaction.
        </span>
      </div>

      <div className="gv-stage r5-gv-stage" aria-live="polite">
        <div className="r5-gv-stagehead">
          <div className="gv-kicker">{scene.kicker}</div>
          <h3>{scene.title}</h3>
        </div>
        <div className={`gv-visual r5-gv-visual r5-gv-visual-${scene.id}`}>{scene.render()}</div>
        <p className="gv-caption r5-gv-caption">{scene.caption}</p>
      </div>

      <div className="gv-controls r5-gv-controls">
        <div className="r5-gv-ctrls">
          <button type="button" className="r5-gv-ctrl" onClick={prev} disabled={step === 0} aria-label="Previous scene">
            ← Back
          </button>
          {!reduced && (
            <button
              type="button"
              className="r5-gv-ctrl r5-gv-ctrl--gold"
              onClick={() => {
                if (step >= last) setStep(0);
                setPlaying((p) => !p);
              }}
              aria-label={playing ? "Pause" : "Play"}
              aria-pressed={playing}
            >
              {playing ? "Pause" : "Play"}
            </button>
          )}
          <button
            type="button"
            className="r5-gv-ctrl r5-gv-ctrl--next"
            onClick={() => {
              setPlaying(false);
              next();
            }}
            disabled={step === last}
            aria-label="Next scene"
          >
            Next →
          </button>
          <button type="button" className="r5-gv-ctrl" onClick={replay} aria-label="Replay from scene 1">
            ↺ Replay
          </button>
        </div>
        <div className="gv-dots r5-gv-dots" role="tablist" aria-label="Scenes">
          {scenes.map((s, i) => (
            <button
              key={s.id}
              type="button"
              role="tab"
              aria-selected={i === step}
              aria-label={`Scene ${i + 1}: ${s.title}`}
              className={`gv-dot r5-gv-dot ${i === step ? "on" : ""}`}
              onClick={() => {
                setPlaying(false);
                setStep(i);
              }}
            >
              <span>{i + 1}</span>
            </button>
          ))}
        </div>
      </div>
      <div className="gv-foot r5-gv-foot">
        <span>
          Scene {step + 1} of {scenes.length} · driven by the flagship record · {FLAGSHIP.address.slice(0, 8)}…
          {FLAGSHIP.address.slice(-5)}
        </span>
        <span className="r5-gv-foot-note">BSC Testnet 97 · mock assets · public evidence only</span>
      </div>
    </div>
  );
}
