"use client";

import Link from "next/link";
import { useAccount, useReadContract } from "wagmi";
import { formatUnits } from "viem";
import { AUCTION_ADDRESS, auctionAbi } from "@/lib/config";
import { addressUrl, formatUnits6, liveAuction } from "@/lib/evidence";
import { formatUtcDate } from "@/lib/format";

const fmt = (v?: bigint) => (v === undefined ? "…" : formatUnits(v, 6));

export function IssuerDashboard() {
  const { address } = useAccount();
  const live = liveAuction();
  const reserveLabel = formatUnits6(live.parameters.reservePriceRaw);
  const closeLabel = live.parameters.closeTime ? formatUtcDate(live.parameters.closeTime).split(",")[0] : "close";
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

  const phaseName = phase === undefined ? "…" : ["Open", "Closed", "Revealed", "Settled", "Failed", "Cancelled"][Number(phase)] ?? "?";
  const proceeds = settled && !failed && clearing !== undefined ? `${formatUnits(clearing * 3n, 6)} cUSDC` : "—";
  const revealCount = phase !== undefined && Number(phase) >= 2 ? 1 : 0;

  return (
    <div className="issuer-grid">
      <div className="room2">
        <div className="room2-head">
          <div>
            <div className="envel-kicker" style={{ color: "var(--gold-2)" }}>Launch Studio · issuer dashboard</div>
            <div className="room2-title">LUMEN GENESIS</div>
            <div className="room2-addr">
              {AUCTION_ADDRESS.slice(0, 10)}…{AUCTION_ADDRESS.slice(-6)} · BNB testnet 97 ·{" "}
              <a href={addressUrl(AUCTION_ADDRESS)} target="_blank" rel="noreferrer">BscScan ↗</a>
            </div>
          </div>
          <div className="room2-phase">
            <span className={`phase2 ${Number(phase) === 0 ? "open" : ""}`}><span className="dot" />{phaseName}</span>
            <span className="room2-count">{closeTime ? `closes ${formatUtcDate(Number(closeTime))}` : ""}</span>
          </div>
        </div>

        <div className="stat2-grid">
          <div className="stat2"><div className="stat2-k">Encrypted bids</div><div className="stat2-v">{bidCount?.toString() ?? "…"}</div><div className="stat2-s">quantities + prices</div></div>
          <div className="stat2"><div className="stat2-k">Public reveals</div><div className="stat2-v gold">{revealCount}</div><div className="stat2-s">b3 only</div></div>
          <div className="stat2"><div className="stat2-k">Winner list</div><div className="stat2-v teal">Not published</div><div className="stat2-s">wallet activity is public</div></div>
          <div className="stat2"><div className="stat2-k">Clearing price</div><div className="stat2-v gold">{settled && !failed ? fmt(clearing) : "sealed"}<small>cUSDC</small></div><div className="stat2-s">after settlement</div></div>
        </div>

        <div className="panel2" style={{ marginTop: 18 }}>
          <div className="obs2"><span>Network</span><b>BNB Smart Chain Testnet (97)</b></div>
          <div className="obs2"><span>Reserve price</span><b>{fmt(reserve)} cUSDC</b></div>
          <div className="obs2"><span>Wallet cap</span><b>{cap?.toString() ?? "…"} tokens</b></div>
          <div className="obs2"><span>Vesting start</span><b>{vestStart ? formatUtcDate(Number(vestStart)) : "…"}</b></div>
          <div className="obs2"><span>Cliff / duration</span><b>{cliff?.toString() ?? "…"}s / {vestDur?.toString() ?? "…"}s</b></div>
          <div className="obs2"><span>Aggregate proceeds</span><b>{proceeds}</b></div>
          <div className="obs2"><span>Claim tracking</span><b>per bidder · see Settlement Room</b></div>
        </div>

        <div className="hint2" style={{ marginTop: 12 }}>
          Individual bids, quantities, refunds, allocations and vesting balances remain encrypted. You are connected as{" "}
          {address ? `${address.slice(0, 6)}…${address.slice(-4)}` : "no wallet"} — the issuer dashboard never decrypts bidder data.
        </div>

        <div className="actions2">
          <Link className="pbtn pbtn--gold pbtn--sm" href="/settlement">Open Settlement Room</Link>
          <a className="pbtn pbtn--ghost pbtn--sm" href={addressUrl(AUCTION_ADDRESS)} target="_blank" rel="noreferrer">View contract</a>
          <Link className="pbtn pbtn--ghost pbtn--sm" href="/app">Investor cockpit</Link>
        </div>
      </div>

      <div className="pcard">
        <div className="num">Prototype interface</div>
        <h3>Create a launch</h3>
        <p className="small">
          In this prototype the launch parameters are fixed at contract deployment. This form is a product surface and is
          not connected to a factory contract yet.
        </p>
        <div className="form-row">
          <div className="field"><label>Launch name</label><input disabled value="Lumen Genesis" /></div>
          <div className="field"><label>Token symbol</label><input disabled value="$LUMEN" /></div>
        </div>
        <div className="form-row">
          <div className="field"><label>Sale supply</label><input disabled value="3 allocation blocks" /></div>
          <div className="field"><label>Reserve price</label><input disabled value={`${reserveLabel ?? "…"} cUSDC`} /></div>
        </div>
        <div className="form-row">
          <div className="field"><label>Wallet cap</label><input disabled value={`${live.parameters.walletCap ?? "…"} tokens`} /></div>
          <div className="field"><label>Required tier</label><input disabled value="0 (public)" /></div>
        </div>
        <div className="form-row">
          <div className="field"><label>Sale duration</label><input disabled value={`until ${closeLabel}`} /></div>
          <div className="field"><label>Vesting start</label><input disabled value="at close" /></div>
        </div>
        <div className="form-row">
          <div className="field"><label>Vesting cliff</label><input disabled value="0s" /></div>
          <div className="field"><label>Vesting duration</label><input disabled value={live.parameters.vesting?.duration ?? "…"} /></div>
        </div>
        <button className="pbtn pbtn--ink mt-3" disabled style={{ width: "100%" }}>
          Deploy launch (not connected in prototype)
        </button>
        <div className="proto-note">
          Not connected: this screen does not create a contract. A real launch is deployed with{" "}
          <code>contracts/script/Deploy.s.sol</code> and recorded in <code>contracts/deployments/97.json</code>.
        </div>
      </div>
    </div>
  );
}
