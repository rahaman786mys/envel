"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { GlassVault } from "./GlassVault";
import { AuctionComparison } from "./experience";
import { FLAGSHIP_COMPLETED_AUCTION_ID, addressUrl, byId, completedAuctions, formatUnits6, liveAuction, txUrl } from "@/lib/evidence";
import { formatUtcDate } from "@/lib/format";

const JUDGE_ADDRESS = liveAuction().address;
const V1_ADDRESS = "0x9F6be7eEcB55Fe740744A72c190E3721BCF1ca39";
const V2_ADDRESS = "0x987C2c4F70593ce0EDF4226Ac4Ef45b52b41f889";
const FLAGSHIP_SOURCIFY = "https://sourcify.dev/#/lookup/0xeE557Ac5eBb60D4e7c26097d202776D7080FB89E";
const sourcifyLookup = (address: string) => `https://sourcify.dev/#/lookup/${address}`;

const STEPS = [
  { id: "step-1", label: "Problem", short: "Problem" },
  { id: "step-2", label: "Confidential computation", short: "Compute" },
  { id: "step-3", label: "Completed settlement", short: "Settlement" },
  { id: "step-4", label: "Verify", short: "Verify" },
  { id: "step-5", label: "Readiness", short: "Readiness" },
];

export function JudgeMode() {
  const [step, setStep] = useState(0);
  const [done, setDone] = useState(false);
  const flagship = byId(FLAGSHIP_COMPLETED_AUCTION_ID)!;
  const price = formatUnits6(flagship.settlement.clearingPriceRaw) ?? "6.00";
  const bids = flagship.transactions.filter((t) => t.label.startsWith("sealed bid")).length;
  const close = flagship.parameters.closeTime ? formatUtcDate(flagship.parameters.closeTime) : "recorded on chain";
  const flagshipVerified = flagship.sourceVerification === "verified";
  const documentedDeployments = [...completedAuctions(), liveAuction()];
  const verifiedCount = documentedDeployments.filter((a) => a.sourceVerification === "verified").length;
  const sourceSummary = verifiedCount === documentedDeployments.length
    ? `All ${verifiedCount} documented deployments verified on Sourcify (source matches bytecode)`
    : `${verifiedCount} of ${documentedDeployments.length} documented deployments verified on Sourcify`;

  useEffect(() => {
    const fromHash = () => {
      const h = window.location.hash.replace("#", "");
      const i = STEPS.findIndex((s) => s.id === h);
      if (i >= 0) {
        setDone(false);
        setStep(i);
      }
    };
    fromHash();
    window.addEventListener("hashchange", fromHash);
    window.addEventListener("popstate", fromHash);
    return () => {
      window.removeEventListener("hashchange", fromHash);
      window.removeEventListener("popstate", fromHash);
    };
  }, []);

  const go = useCallback((i: number) => {
    const next = Math.max(0, Math.min(STEPS.length - 1, i));
    setStep(next);
    try {
      window.history.pushState(null, "", `#${STEPS[next].id}`);
    } catch {
      /* history may be unavailable in embedded views */
    }
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement | null;
      if (t && (t.closest("input, textarea, select"))) return;
      // The Glass Vault owns arrow keys while focus is inside it.
      if (t && t.closest(".glass-vault")) return;
      if (e.key === "ArrowRight") go(step + 1);
      if (e.key === "ArrowLeft") go(step - 1);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [step, go]);

  const selectStep = (i: number) => {
    setDone(false);
    go(i);
  };

  return (
    <div className="judge r5-judge">
      <h1 className="sr-only">ENVEL guided demonstration — private demand, public settlement in 90 seconds</h1>

      <header className="r5-jbar">
        <div className="r5-jbrand">
          <span className="r5-jlogo">ENVEL</span>
          <span className="r5-jmode">Guided demonstration</span>
        </div>
        <div className="r5-jstep-ind" aria-live="polite">
          Step {step + 1} of {STEPS.length} · {STEPS[step].short}
        </div>
        <Link className="r5-jexit" href="/">
          Exit <span aria-hidden="true">✕</span>
        </Link>
      </header>

      <div className="r5-jprogress" aria-hidden="true">
        <div className="r5-jprogress-bar" style={{ width: `${done ? 100 : ((step + 1) / STEPS.length) * 100}%` }} />
      </div>

      <div className="r5-jnavrow">
        <nav className="judge-tabs r5-jtabs" aria-label="Steps">
          {STEPS.map((s, i) => (
            <button
              key={s.id}
              type="button"
              className={i === step && !done ? "on" : ""}
              aria-current={i === step && !done ? "step" : undefined}
              onClick={() => selectStep(i)}
            >
              <span>{i + 1}</span>
              {s.label}
            </button>
          ))}
        </nav>
        <label className="r5-jump">
          <span>Jump to step</span>
          <select
            value={done ? "" : step}
            aria-label="Jump to step"
            onChange={(e) => {
              if (e.target.value !== "") selectStep(Number(e.target.value));
            }}
          >
            {STEPS.map((s, i) => (
              <option key={s.id} value={i}>
                Step {i + 1} of {STEPS.length} · {s.label}
              </option>
            ))}
          </select>
        </label>
      </div>

      {done ? (
        <div className="judge-step r5-jstep r5-jend">
          <div className="judge-k">Demonstration complete</div>
          <h2>That is ENVEL.</h2>
          <p className="lead">
            Confidential capital formation: the settlement can be checked on chain without publishing individual
            bids, allocations or vesting balances. The public record shows what happened; the encrypted values stay
            private.
          </p>
          <div className="r5-jend-actions">
            <Link className="pbtn pbtn--wax r5-btn" href="/app">
              Enter the live Judge Auction
            </Link>
            <a className="pbtn pbtn--line r5-btn" href="https://github.com/rahaman786mys/envel" target="_blank" rel="noreferrer">
              Inspect the repository ↗
            </a>
            <Link className="pbtn pbtn--line r5-btn" href="/proof">
              Open the full proof page
            </Link>
          </div>
          <p className="small mt-3">
            Testnet prototype · mock assets · confidential, not anonymous · not audited · not an offering · mainnet not
            enabled.
          </p>
        </div>
      ) : step === 0 ? (
        <div className="judge-step r5-jstep">
          <div className="judge-k">01 · The problem</div>
          <h2>A public book exposes strategy. A sealed book keeps bids encrypted.</h2>
          <AuctionComparison headingLevel={3} compact />
          <div className="judge-nav r5-jnav">
            <span className="small">Use ← → or the controls. Every step is skippable. No wallet required.</span>
            <button type="button" className="pbtn pbtn--gold r5-btn" onClick={() => go(1)}>
              Next: watch the computation
            </button>
          </div>
        </div>
      ) : step === 1 ? (
        <div className="judge-step r5-jstep">
          <div className="judge-k">02 · Confidential computation</div>
          <h2>Watch an auction settle without opening a bid.</h2>
          <GlassVault compact />
          <div className="judge-nav r5-jnav">
            <button type="button" className="pbtn pbtn--ghost r5-btn" onClick={() => go(0)}>
              ← Back
            </button>
            <button type="button" className="pbtn pbtn--gold r5-btn" onClick={() => go(2)}>
              Next: the settlement record
            </button>
          </div>
        </div>
      ) : step === 2 ? (
        <div className="judge-step r5-jstep">
          <div className="judge-k">03 · Completed settlement</div>
          <h2>One deployment. Real transactions.</h2>
          <div className="r5-js3">
            <div className="r5-js3-main">
              <div className="r5-js3-pricebox">
                <div className="r5-js3-k">Public clearing price</div>
                <div className="r5-js3-price r5-tnum">
                  {price}
                  <small>cUSDC</small>
                </div>
                <div className="r5-js3-s">The only bid-derived value made publicly decryptable.</div>
              </div>
              <dl className="r5-js3-facts">
                <div><dt>Deployment</dt><dd>Flagship · {flagship.title}</dd></div>
                <div><dt>Version</dt><dd>{flagship.version.toUpperCase()} (quantity, cap, vesting)</dd></div>
                <div><dt>Network</dt><dd>{flagship.network} · chain {flagship.chainId}</dd></div>
                <div><dt>Sealed bids</dt><dd>{bids} (documented public count)</dd></div>
                <div><dt>Closing time</dt><dd>{close}</dd></div>
                <div><dt>Source verification</dt><dd>{flagshipVerified ? "Sourcify verified (creation + runtime match, chain 97)" : "Not yet verified on Sourcify"} — separate from KMS proof</dd></div>
                <div><dt>KMS settlement proof</dt><dd>Settle transaction recorded on chain</dd></div>
              </dl>
            </div>
            <div className="r5-js3-side">
              <div className="r5-js3-notes">
                <h3>What this proves</h3>
                <p>{flagship.reviewNotes?.proves}</p>
                <h3>What remains public</h3>
                <p>{flagship.reviewNotes?.remainsPublic}</p>
                <h3>What it does not prove</h3>
                <p>{flagship.reviewNotes?.doesNotProve}</p>
              </div>
              <div className="r5-js3-actions">
                <Link className="pbtn pbtn--ink pbtn--sm r5-btn" href={`/passport/?a=${flagship.address}`}>
                  Open Passport
                </Link>
                <Link className="pbtn pbtn--ghost pbtn--sm r5-btn" href={`/settlement?ref=${flagship.id}`}>
                  View settlement
                </Link>
                {flagshipVerified && (
                  <a className="r5-textlink" href={FLAGSHIP_SOURCIFY} target="_blank" rel="noreferrer">
                    Sourcify match ↗
                  </a>
                )}
                <code className="r5-js3-addr">{flagship.address}</code>
              </div>
            </div>
          </div>
          <div className="judge-nav r5-jnav">
            <button type="button" className="pbtn pbtn--ghost r5-btn" onClick={() => go(1)}>
              ← Back
            </button>
            <button type="button" className="pbtn pbtn--gold r5-btn" onClick={() => go(3)}>
              Next: verify it yourself
            </button>
          </div>
        </div>
      ) : step === 3 ? (
        <div className="judge-step r5-jstep">
          <div className="judge-k">04 · Verify</div>
          <h2>Do not trust this page. Check the chain.</h2>
          <ul className="r5-jchecklist">
            <li>
              <span className="r5-jc-purpose">See who asked for the reveal, and when</span>
              {flagship.settlement.requestRevealTx && (
                <a href={txUrl(flagship.settlement.requestRevealTx)} target="_blank" rel="noreferrer">
                  requestReveal transaction ↗
                </a>
              )}
            </li>
            <li>
              <span className="r5-jc-purpose">Check that settle() verified the KMS proof on chain</span>
              {flagship.settlement.settleTx && (
                <a href={txUrl(flagship.settlement.settleTx)} target="_blank" rel="noreferrer">
                  settle transaction ↗
                </a>
              )}
            </li>
            <li>
              <span className="r5-jc-purpose">Confirm the contract holds the documented parameters and events</span>
              <a href={addressUrl(flagship.address)} target="_blank" rel="noreferrer">
                Contract on BscScan ↗
              </a>
            </li>
            <li>
              <span className="r5-jc-purpose">Compare the address, hashes and disclosed values to the record</span>
              <a href="https://github.com/rahaman786mys/envel/blob/main/contracts/deployments/97.json" target="_blank" rel="noreferrer">
                Deployment record (97.json) ↗
              </a>
            </li>
            <li>
              <span className="r5-jc-purpose">Check that every documented deployment matches its published source</span>
              <a href={sourcifyLookup(V1_ADDRESS)} target="_blank" rel="noreferrer">
                Sourcify · v1 ↗
              </a>{" "}
              <a href={sourcifyLookup(V2_ADDRESS)} target="_blank" rel="noreferrer">
                v2 ↗
              </a>{" "}
              <a href={sourcifyLookup(flagship.address)} target="_blank" rel="noreferrer">
                flagship v3 ↗
              </a>{" "}
              <a href={sourcifyLookup(JUDGE_ADDRESS)} target="_blank" rel="noreferrer">
                Judge v3 ↗
              </a>
            </li>
            <li>
              <span className="r5-jc-purpose">Review what the test suite covers — not a substitute for an audit</span>
              <a href="https://github.com/rahaman786mys/envel/tree/main/contracts/test" target="_blank" rel="noreferrer">
                Foundry test suite (34 tests) ↗
              </a>
            </li>
            <li>
              <span className="r5-jc-purpose">Inspect all receipts and the privacy permissions together</span>
              <Link href="/settlement">Settlement Room</Link>
            </li>
          </ul>
          <p className="r5-jnote">
            Source verification (Sourcify) and KMS settlement proof verification are different checks. The flagship v3
            deployment is {flagshipVerified ? (
              <>
                <b>verified on Sourcify</b> (creation + runtime match, chain 97)
              </>
            ) : (
              <b>not yet verified on Sourcify</b>
            )}; its KMS settlement proof is recorded in the settle transaction above. Neither is an audit.
          </p>
          <div className="judge-nav r5-jnav">
            <button type="button" className="pbtn pbtn--ghost r5-btn" onClick={() => go(2)}>
              ← Back
            </button>
            <button type="button" className="pbtn pbtn--gold r5-btn" onClick={() => go(4)}>
              Next: production readiness
            </button>
          </div>
        </div>
      ) : (
        <div className="judge-step r5-jstep">
          <div className="judge-k">05 · Production readiness</div>
          <h2>What is real, and what is not.</h2>
          <div className="r5-jready">
            <div className="r5-jready-col r5-jready--ok">
              <h3>Works today on testnet</h3>
              <ul>
                <li>End-to-end lifecycle on chain 97: sealed bids, reveal, settlement, claims and vesting claims</li>
                <li>34 Foundry tests, differential fuzz, a 12-bidder load test and an ACL denial suite</li>
                <li>{sourceSummary}</li>
                <li>Immutable contract: no owner, admin, pause, cancel or upgrade</li>
                <li>Honest privacy boundaries documented alongside each proof</li>
              </ul>
            </div>
            <div className="r5-jready-col r5-jready--gap">
              <h3>Production gaps</h3>
              <ul>
                <li>Independent security audit — required, not yet performed</li>
                <li>HCU measured on chain and scalability testing</li>
                <li>ERC-7984 delivery asset; encrypted eligibility credentials</li>
                <li>Legal and compliance wrapper; KYC/AML integration</li>
              </ul>
            </div>
            <div className="r5-jready-col r5-jready--trust">
              <h3>Trust assumptions</h3>
              <ul>
                <li>FHEVM coprocessor and KMS are trusted for correct computation and decryption</li>
                <li>KMS proof binds handles and cleartexts; it does not prove the source matches bytecode</li>
                <li>Public metadata can allow inference in small auctions; not anonymous</li>
                <li>Testnet prototype with mock assets; mainnet is not enabled</li>
              </ul>
            </div>
          </div>
          <div className="r5-jflag">
            <b>Mainnet disabled</b>
            <span>Testnet-only prototype. Independent audit required before any real-value launch.</span>
          </div>
          <div className="judge-nav r5-jnav">
            <button type="button" className="pbtn pbtn--ghost r5-btn" onClick={() => go(3)}>
              ← Back
            </button>
            <button type="button" className="pbtn pbtn--gold r5-btn" onClick={() => setDone(true)}>
              Finish demonstration
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
