"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { byId, FLAGSHIP_COMPLETED_AUCTION_ID, formatUnits6, txUrl } from "@/lib/evidence";

type Scene = {
  id: number;
  kicker: string;
  title: string;
  caption: string;
  render: () => React.ReactNode;
};

const FLAGSHIP = byId(FLAGSHIP_COMPLETED_AUCTION_ID)!;

export function GlassVault({ compact = false }: { compact?: boolean }) {
  const [step, setStep] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [reduced, setReduced] = useState(false);
  const ref = useRef<HTMLDivElement | null>(null);
  const [visible, setVisible] = useState(true);

  const price = formatUnits6(FLAGSHIP.settlement.clearingPriceRaw) ?? "UNKNOWN";
  const bidCount = FLAGSHIP.transactions.filter((t) => t.label.startsWith("sealed bid")).length;
  const n = Math.max(bidCount, 3);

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

  const scenes: Scene[] = useMemo(
    () => [
      {
        id: 0,
        kicker: "01 · private demand",
        title: "Sealed bids arrive",
        caption: `${n} wallets sealed a price and a quantity. Addresses and timing are public; amounts and quantities are encrypted.`,
        render: () => (
          <div className="gv-envelopes">
            {Array.from({ length: n }).map((_, i) => (
              <div className="gv-env" key={i} style={{ animationDelay: `${i * 0.14}s` }}>
                <div className="gv-flap" />
                <div className="gv-seal">E</div>
                <div className="gv-bar" />
                <div className="gv-bar short" />
              </div>
            ))}
          </div>
        ),
      },
      {
        id: 1,
        kicker: "02 · computing over encrypted data",
        title: "FHE ranks what it cannot read",
        caption:
          "Schematic of the documented contract steps: encrypted comparisons, a top-3 kept as ciphertext, encrypted leader indices and the wallet cap. No plaintext exists during this computation.",
        render: () => (
          <div className="gv-compute">
            <div className="gv-node">
              <div className="gv-node-k">encrypted inputs</div>
              <div className="gv-ct">b1 b2 b3 = ██████</div>
              <div className="gv-ct">q = ██████</div>
            </div>
            <div className="gv-arrows" aria-hidden="true">→</div>
            <div className="gv-engine">
              <div className="gv-engine-ring" />
              <div className="gv-engine-core">FHE</div>
              <div className="gv-ops">
                <span>FHE.gt</span><span>FHE.select</span><span>min(q, cap)</span><span>eq(idx, l1..l3)</span>
              </div>
            </div>
            <div className="gv-arrows" aria-hidden="true">→</div>
            <div className="gv-node">
              <div className="gv-node-k">encrypted outputs</div>
              <div className="gv-ct">allocation = ██████</div>
              <div className="gv-ct">refund = ██████</div>
            </div>
          </div>
        ),
      },
      {
        id: 2,
        kicker: "03 · selective disclosure",
        title: "One handle leaves the vault",
        caption:
          "requestReveal() makes exactly one stored handle publicly decryptable: b3. The contract verifies the KMS proof before using the value.",
        render: () => (
          <div className="gv-disclose">
            <div className="gv-dim">
              {["b1", "b2", "l1", "l2", "l3", "q", "refund", "allocation"].map((x) => (
                <span key={x} className="gv-dim-item">{x} ██</span>
              ))}
            </div>
            <div className="gv-line">
              <span className="gv-line-k">b3</span>
              <span className="gv-line-bar" />
              <span className="gv-line-v">made publicly decryptable</span>
            </div>
            {FLAGSHIP.settlement.requestRevealTx && (
              <a className="gv-tx" href={txUrl(FLAGSHIP.settlement.requestRevealTx)} target="_blank" rel="noreferrer">
                requestReveal transaction ↗
              </a>
            )}
          </div>
        ),
      },
      {
        id: 3,
        kicker: "04 · the reveal",
        title: "The clearing price",
        caption:
          "KMS proof verified on-chain in settle(). Source verification (Sourcify) is a different check and is reported separately.",
        render: () => (
          <div className="gv-reveal">
            <div className="gv-reveal-k">public clearing price</div>
            <div className="gv-reveal-v">{price}<span>cUSDC</span></div>
            <div className="gv-stamp">settled</div>
            {FLAGSHIP.settlement.settleTx && (
              <a className="gv-tx" href={txUrl(FLAGSHIP.settlement.settleTx)} target="_blank" rel="noreferrer">
                settle transaction ↗
              </a>
            )}
          </div>
        ),
      },
      {
        id: 4,
        kicker: "05 · evidence",
        title: "What the record shows",
        caption: "Public evidence is linked; everything about individual bidders stays out of this replay.",
        render: () => (
          <div className="gv-evidence">
            <div>
              <div className="gv-ev-k">Public</div>
              <ul>
                <li>clearing price {price} cUSDC</li>
                <li>bid count · addresses · timing</li>
                <li>contract parameters</li>
                <li>requestReveal and settle transactions</li>
              </ul>
            </div>
            <div>
              <div className="gv-ev-k">Confidential</div>
              <ul>
                <li>bid amounts and quantities</li>
                <li>allocations and refunds</li>
                <li>vesting balances</li>
                <li>winner identities (not published; wallet activity is public)</li>
              </ul>
            </div>
          </div>
        ),
      },
    ],
    [n, price],
  );

  const last = scenes.length - 1;
  const next = useCallback(() => setStep((s) => Math.min(last, s + 1)), [last]);
  const prev = useCallback(() => setStep((s) => Math.max(0, s - 1)), []);

  useEffect(() => {
    if (!playing || reduced || !visible) return;
    const t = setInterval(() => {
      setStep((s) => {
        if (s >= last) {
          setPlaying(false);
          return s;
        }
        return s + 1;
      });
    }, 4200);
    return () => clearInterval(t);
  }, [playing, reduced, visible, last]);

  const onKey = (e: React.KeyboardEvent) => {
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

  return (
    <div className={`glass-vault ${compact ? "compact" : ""}`} ref={ref} role="group" aria-label="Historical replay of a completed auction" tabIndex={0} onKeyDown={onKey}>
      <div className="gv-head">
        <span className="sc sc--replay">Historical replay</span>
        <span className="gv-label">Explanatory animation of a completed auction. Not a live transaction.</span>
      </div>

      <div className="gv-stage" aria-live="polite">
        <div className="gv-kicker">{scene.kicker}</div>
        <h3>{scene.title}</h3>
        <div className={`gv-visual gv-visual-${scene.id}`}>{scene.render()}</div>
        <p className="gv-caption">{scene.caption}</p>
      </div>

      <div className="gv-controls">
        <button className="pbtn pbtn--ghost pbtn--sm" onClick={prev} disabled={step === 0} aria-label="Previous scene">← Back</button>
        <div className="gv-dots" role="tablist" aria-label="Scenes">
          {scenes.map((s, i) => (
            <button key={s.id} role="tab" aria-selected={i === step} aria-label={`Scene ${i + 1}: ${s.title}`} className={`gv-dot ${i === step ? "on" : ""}`} onClick={() => setStep(i)} />
          ))}
        </div>
        {!reduced && (
          <button className="pbtn pbtn--ghost pbtn--sm" onClick={() => setPlaying((p) => !p)} aria-label={playing ? "Pause" : "Play"}>
            {playing ? "Pause" : "Play"}
          </button>
        )}
        <button className="pbtn pbtn--gold pbtn--sm" onClick={next} disabled={step === last} aria-label="Next scene">Next →</button>
      </div>
      <div className="gv-foot">
        Scene {step + 1} of {scenes.length} · driven by the flagship record · {FLAGSHIP.address.slice(0, 8)}…{FLAGSHIP.address.slice(-5)}
      </div>
    </div>
  );
}
