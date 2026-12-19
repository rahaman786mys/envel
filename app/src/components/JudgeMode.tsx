"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { GlassVault } from "./GlassVault";
import { StatusChip } from "./ui";
import { FLAGSHIP_COMPLETED_AUCTION_ID, addressUrl, byId, formatUnits6, txUrl } from "@/lib/evidence";

const STEPS = [
  { id: "step-1", label: "Problem" },
  { id: "step-2", label: "Confidential computation" },
  { id: "step-3", label: "Completed settlement" },
  { id: "step-4", label: "Verify" },
  { id: "step-5", label: "Readiness" },
];

export function JudgeMode() {
  const [step, setStep] = useState(0);
  const [done, setDone] = useState(false);
  const flagship = byId(FLAGSHIP_COMPLETED_AUCTION_ID)!;
  const price = formatUnits6(flagship.settlement.clearingPriceRaw) ?? "UNKNOWN";

  useEffect(() => {
    const fromHash = () => {
      const h = window.location.hash.replace("#", "");
      const i = STEPS.findIndex((s) => s.id === h);
      if (i >= 0) setStep(i);
    };
    fromHash();
    window.addEventListener("hashchange", fromHash);
    return () => window.removeEventListener("hashchange", fromHash);
  }, []);

  const go = useCallback((i: number) => {
    const next = Math.max(0, Math.min(STEPS.length - 1, i));
    setStep(next);
    history.replaceState(null, "", `#${STEPS[next].id}`);
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      // The Glass Vault owns arrow keys while it has focus.
      if (e.target instanceof Element && e.target.closest(".glass-vault")) return;
      if (e.key === "ArrowRight") go(step + 1);
      if (e.key === "ArrowLeft") go(step - 1);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [step, go]);

  return (
    <div className="judge">
      <div className="judge-top">
        <div className="flex between">
          <StatusChip kind="HISTORICAL_REPLAY">Judge mode · guided</StatusChip>
          <span className="judge-time">about 90 seconds · no wallet required</span>
        </div>
        <div className="judge-progress" aria-label="Progress">
          <div className="judge-progress-bar" style={{ width: `${done ? 100 : ((step + 1) / STEPS.length) * 100}%` }} />
        </div>
        <nav className="judge-tabs" aria-label="Steps">
          {STEPS.map((s, i) => (
            <button key={s.id} className={i === step && !done ? "on" : ""} aria-current={i === step && !done ? "step" : undefined} onClick={() => { setDone(false); go(i); }}>
              {i + 1}. {s.label}
            </button>
          ))}
        </nav>
      </div>

      {done ? (
        <div className="judge-step judge-end">
          <h2>That is ENVEL.</h2>
          <p className="lead">Confidential capital formation: the market can verify the rules were followed without learning individual bids, allocations or vesting balances.</p>
          <div className="judge-choices">
            <Link className="pbtn pbtn--wax" href="/app">Submit a real testnet bid</Link>
            <a className="pbtn pbtn--line" href="https://github.com/rahaman786mys/envel" target="_blank" rel="noreferrer">Inspect the repository</a>
            <Link className="pbtn pbtn--line" href="/docs">Read the architecture</Link>
            <button className="pbtn pbtn--ghost" disabled aria-disabled="true">Watch the film · coming by Jan 11</button>
            <Link className="pbtn pbtn--ghost" href="/proof">Open the full proof page</Link>
          </div>
          <p className="small mt-3">Testnet prototype · mock assets · confidential, not anonymous · not audited · not an offering.</p>
        </div>
      ) : step === 0 ? (
        <div className="judge-step">
          <div className="judge-k">01 · the problem</div>
          <h2>Token sales leak the one thing that should be private: demand.</h2>
          <div className="judge-two">
            <div>
              <h3>In a public launch</h3>
              <ul className="judge-list bad">
                <li>Every bid and quantity is visible to everyone</li>
                <li>Snipers read the book and outbid by a tick</li>
                <li>Whales are watched, allocations and wallets are linked</li>
                <li>One leaked screenshot anchors the next negotiation</li>
                <li>Commit–reveal still exposes every bid before settlement</li>
              </ul>
            </div>
            <div>
              <h3>With ENVEL</h3>
              <ul className="judge-list good">
                <li>Bid price and requested quantity are encrypted inputs</li>
                <li>FHE ranks demand and applies the wallet cap on ciphertext</li>
                <li>Only the clearing price is made publicly decryptable</li>
                <li>Claims are winner-blind; the contract publishes no winner list</li>
                <li>Allocations vest privately to each bidder</li>
              </ul>
            </div>
          </div>
          <div className="judge-nav">
            <span className="small">Use ← → or the buttons. Every step is skippable.</span>
            <button className="pbtn pbtn--gold" onClick={() => go(1)}>Next: see the computation</button>
          </div>
        </div>
      ) : step === 1 ? (
        <div className="judge-step">
          <div className="judge-k">02 · confidential computation</div>
          <h2>Watch an auction settle without opening a bid.</h2>
          <GlassVault compact />
          <div className="judge-nav">
            <button className="pbtn pbtn--ghost" onClick={() => go(0)}>Back</button>
            <button className="pbtn pbtn--gold" onClick={() => go(2)}>Next: the settlement record</button>
          </div>
        </div>
      ) : step === 2 ? (
        <div className="judge-step">
          <div className="judge-k">03 · completed settlement</div>
          <h2>One deployment. Real transactions.</h2>
          <p className="lead">
            Flagship demonstration: <b>{flagship.title}</b> on BNB testnet 97. Clearing price <b>{price} cUSDC</b>, wallet cap {flagship.parameters.walletCap ?? "UNKNOWN"}.
          </p>
          <div className="judge-two">
            <div className="receipt2">
              <div className="rk">Completed auction · {flagship.version.toUpperCase()}</div>
              <div className="rrow"><span>Contract</span><b>{flagship.address.slice(0, 12)}…{flagship.address.slice(-8)}</b></div>
              <div className="rrow"><span>Clearing price</span><b>{price} cUSDC</b></div>
              <div className="rrow"><span>Sealed bids</span><b>{flagship.transactions.filter((t) => t.label.startsWith("sealed bid")).length}</b></div>
              <div className="rrow"><span>Winner list</span><b>not published · wallet activity is public</b></div>
              <div className="rrow"><span>Source verification</span><b>{flagship.sourceVerification === "verified" ? "Sourcify ✓" : "not yet verified"}</b></div>
              <div className="rrow"><span>Evidence last checked</span><b>{flagship.lastChecked}</b></div>
            </div>
            <div>
              <h3>What this proves</h3>
              <p className="small">{flagship.reviewNotes?.proves}</p>
              <h3>What remains public</h3>
              <p className="small">{flagship.reviewNotes?.remainsPublic}</p>
              <h3>What this does not prove</h3>
              <p className="small">{flagship.reviewNotes?.doesNotProve}</p>
            </div>
          </div>
          <div className="judge-nav">
            <button className="pbtn pbtn--ghost" onClick={() => go(1)}>Back</button>
            <button className="pbtn pbtn--gold" onClick={() => go(3)}>Next: verify it yourself</button>
          </div>
        </div>
      ) : step === 3 ? (
        <div className="judge-step">
          <div className="judge-k">04 · verify</div>
          <h2>Do not trust this page. Check the chain.</h2>
          <div className="judge-verify">
            {flagship.settlement.requestRevealTx && <a href={txUrl(flagship.settlement.requestRevealTx)} target="_blank" rel="noreferrer">requestReveal transaction</a>}
            {flagship.settlement.settleTx && <a href={txUrl(flagship.settlement.settleTx)} target="_blank" rel="noreferrer">settle transaction (KMS proof)</a>}
            <a href={addressUrl(flagship.address)} target="_blank" rel="noreferrer">Auction contract on BscScan</a>
            <a href="https://github.com/rahaman786mys/envel/blob/main/contracts/deployments/97.json" target="_blank" rel="noreferrer">Deployment record</a>
            <a href="https://github.com/rahaman786mys/envel/tree/main/contracts/test" target="_blank" rel="noreferrer">Test suites (33 Foundry tests)</a>
          </div>
          <p className="small mt-2">
            Source verification (Sourcify) is shown only where it exists (v1 and the Judge Auction). KMS proof verification is a
            different check: it proves a decrypted value is authentic, not that the source matches the bytecode.
          </p>
          <div className="judge-nav">
            <button className="pbtn pbtn--ghost" onClick={() => go(2)}>Back</button>
            <button className="pbtn pbtn--gold" onClick={() => go(4)}>Next: production readiness</button>
          </div>
        </div>
      ) : (
        <div className="judge-step">
          <div className="judge-k">05 · production readiness</div>
          <h2>What is real, and what is not.</h2>
          <div className="judge-two">
            <div>
              <h3>Ready (testnet)</h3>
              <ul className="judge-list good">
                <li>End-to-end lifecycle on chain 97 with settlement and vesting claims</li>
                <li>33 Foundry tests, differential fuzz, ACL denial suite</li>
                <li>CI for contracts and app; immutable contract, no admin</li>
                <li>Honest privacy boundaries documented</li>
              </ul>
            </div>
            <div>
              <h3>Not yet (required for mainnet)</h3>
              <ul className="judge-list bad">
                <li>Independent audit</li>
                <li>HCU measured on chain and scalability testing</li>
                <li>ERC-7984 delivery asset; encrypted eligibility credentials</li>
                <li>Legal/compliance wrapper; KYC/AML integration</li>
                <li>Mainnet is not enabled</li>
              </ul>
            </div>
          </div>
          <div className="judge-nav">
            <button className="pbtn pbtn--ghost" onClick={() => go(3)}>Back</button>
            <button className="pbtn pbtn--gold" onClick={() => setDone(true)}>Finish</button>
          </div>
        </div>
      )}
    </div>
  );
}
