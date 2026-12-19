"use client";

import Link from "next/link";
import { useReadContract } from "wagmi";
import { formatUnits } from "viem";
import { AUCTION_ADDRESS, auctionAbi } from "@/lib/config";
import { PrivacyTable } from "./sections";

const HISTORIC = [
  {
    name: "ENVEL v1 · sealed price discovery",
    addr: "0x9F6be7eEcB55Fe740744A72c190E3721BCF1ca39",
    status: "SETTLED",
    clearing: "7.10 cUSDC",
    bids: "5",
    proves: "Only b3 was publicly decrypted; the KMS proof was verified on-chain; losing bids stayed sealed; winners were never named.",
    public: "bidder addresses, timing, bid count, wrap activity, clearing price",
    encrypted: "bid amounts, top-3 values, leader indices, winner identities, refunds, allocations",
    notProves: "that winners cannot be inferred from claim timing, or that bidders are anonymous",
    txs: [
      ["requestReveal", "0xa4738733e3878b037f2e5ed15964fe6f45d37c11ac1c656eff1e85825a4f33bd"],
      ["settle (KMS proof verified)", "0xa8f6a708e86b271ec58c2ac9cfb6c10160ba8774970f08b35c8233957435a81d"],
    ],
  },
  {
    name: "ENVEL v2 · private quantity + wallet cap",
    addr: "0x987C2c4F70593ce0EDF4226Ac4Ef45b52b41f889",
    status: "SETTLED",
    clearing: "6.00 cUSDC",
    bids: "3",
    proves: "Allocation = min(quantity, cap) computed in FHE: w1 asked 50 and received 25; w3 20; w5 10.",
    public: "same public fields as v1",
    encrypted: "quantities, bids, allocations, refunds",
    notProves: "that bidders are distinct humans (allowlist is per address)",
    txs: [
      ["requestReveal", "0x2a88512d2c3baee8290dbe97f959f9ec795c9780b88ef0ad6e79d310529a9138"],
      ["settle", "0xb21e11e7f87c7ca4a803341f5b618031851bd2df9a5fbd8c65f2b2bd19eb2ed0"],
      ["claim w1 (cap applied, allocation 25)", "0xb4b7e4b12d19411a038935855f8c0f998a67bd114296c47ad35374445c6fc914"],
    ],
  },
  {
    name: "ENVEL v3 · confidential vesting",
    addr: "0xeE557Ac5eBb60D4e7c26097d202776D7080FB89E",
    status: "SETTLED",
    clearing: "6.00 cUSDC",
    bids: "3",
    proves: "Encrypted allocation vested linearly in FHE; w1 claimable 25 fully claimed, w2 claimable 15 fully claimed; the seller never saw vesting balances.",
    public: "vesting schedule (start, cliff, duration), clearing price",
    encrypted: "vested amount, claimed amount, claimable amount per bidder",
    notProves: "that token delivery happened (internal ledger in this MVP)",
    txs: [
      ["requestReveal", "0x395b0c0e47456ebb124b809a4c1f32da6a06830d2f225a7110fc7555d3bcecad"],
      ["settle", "0xaa30daccf271d82b0c9e5c080a80e858baf1d51e6a5bf29c0fa8923e2f540706"],
      ["claim w1 (allocation 25)", "0x17ded2f492dc7ad248da35531892394433425671ba3f52a5f828aa072fa0e88a"],
      ["vested claim w1 (claimable 25, fully claimed)", "0xc651a52d3396660e07823a349f0900b6418434ae63cb6e6532fcfe8a1eeb53fc"],
    ],
  },
];

export function SettlementRoom() {
  const a = { address: AUCTION_ADDRESS, abi: auctionAbi } as const;
  const { data: phase } = useReadContract({ ...a, functionName: "phase" });
  const { data: bidCount } = useReadContract({ ...a, functionName: "bidCount" });
  const { data: clearing } = useReadContract({ ...a, functionName: "clearingPrice" });
  const { data: reserve } = useReadContract({ ...a, functionName: "reservePrice" });
  const { data: settled } = useReadContract({ ...a, functionName: "settled" });
  const { data: closeTime } = useReadContract({ ...a, functionName: "closeTime" });

  const phaseName = phase === undefined ? "…" : ["OPEN", "CLOSED", "REVEALED", "SETTLED", "FAILED", "CANCELLED"][Number(phase)] ?? "?";

  return (
    <div>
      <div className="room2">
        <div className="room2-head">
          <div>
            <div className="envel-kicker" style={{ color: "var(--gold-2)" }}>Settlement Room · live Judge Launch</div>
            <div className="room2-title">LUMEN GENESIS</div>
            <div className="room2-addr">{AUCTION_ADDRESS} · BNB testnet 97</div>
          </div>
          <div className="room2-phase">
            <span className={`phase2 ${Number(phase) === 0 ? "open" : ""}`}><span className="dot" />{phaseName}</span>
            <span className="room2-count">{closeTime ? `closes ${new Date(Number(closeTime) * 1000).toUTCString()}` : ""}</span>
          </div>
        </div>
        <div className="stat2-grid">
          <div className="stat2"><div className="stat2-k">Submitted bids</div><div className="stat2-v">{bidCount?.toString() ?? "…"}</div><div className="stat2-s">sealed</div></div>
          <div className="stat2"><div className="stat2-k">Clearing price</div><div className="stat2-v gold">{settled ? formatUnits(clearing ?? 0n, 6) : "sealed"}<small>cUSDC</small></div><div className="stat2-s">b3 only</div></div>
          <div className="stat2"><div className="stat2-k">Public winner names</div><div className="stat2-v teal">0</div><div className="stat2-s">never published</div></div>
          <div className="stat2"><div className="stat2-k">Reserve</div><div className="stat2-v">{formatUnits(reserve ?? 0n, 6)}<small>cUSDC</small></div><div className="stat2-s">public rule</div></div>
        </div>
        <div className="room2-links">
          <a href={`https://testnet.bscscan.com/address/${AUCTION_ADDRESS}`} target="_blank" rel="noreferrer">Contract on BscScan</a>
          <a href="https://github.com/rahaman786mys/envel/blob/main/contracts/deployments/97.json" target="_blank" rel="noreferrer">Deployment record</a>
          <a href="https://github.com/rahaman786mys/envel/tree/main/docs" target="_blank" rel="noreferrer">Documentation</a>
          <Link href="/app">Investor cockpit</Link>
        </div>
      </div>

      <div className="mt-4">
        <div className="sec-head">
          <h2 className="h-display h-3">Settlement timeline</h2>
        </div>
        <ol className="timeline">
          <li className="done"><div className="tt">Bids encrypted</div><div className="td">one encrypted price + quantity per wallet</div></li>
          <li className="done"><div className="tt">Quantities encrypted</div><div className="td">separate input, verified against the auction contract</div></li>
          <li className="done"><div className="tt">FHE ranking completed</div><div className="td">encrypted top three + encrypted leader indices, constant circuit</div></li>
          <li className="done"><div className="tt">Only b3 reveal requested</div><div className="td">requestReveal() makes exactly one handle publicly decryptable</div></li>
          <li className="done"><div className="tt">KMS proof verified</div><div className="td">settle() checks FHE.checkSignatures against the stored handle</div></li>
          <li className="done"><div className="tt">Settlement completed</div><div className="td">clearing price fixed · seller paid 3 × price</div></li>
          <li className="done"><div className="tt">Winner-blind claims executed</div><div className="td">same call and events for winners and losers</div></li>
          <li className="done"><div className="tt">Private vesting positions created</div><div className="td">encrypted allocation, claimed and claimable</div></li>
        </ol>
      </div>

      <div className="mt-4">
        <div className="sec-head">
          <h2 className="h-display h-3">Privacy table</h2>
          <p>Only permissions that are actually implemented are claimed.</p>
        </div>
        <PrivacyTable />
      </div>

      {HISTORIC.map((p) => (
        <div key={p.addr} className="mt-4">
          <div className="receipt2">
            <div className="rk">Settlement receipt · BSC testnet 97 · {p.status}</div>
            <h3>{p.name}</h3>
            <div className="rrow"><span>Contract</span><b>{p.addr.slice(0, 12)}…{p.addr.slice(-8)}</b></div>
            <div className="rrow"><span>Clearing price</span><b>{p.clearing}</b></div>
            <div className="rrow"><span>Sealed bids</span><b>{p.bids}</b></div>
            <div className="rrow"><span>Winner names</span><b>0</b></div>
            <div className="rrow"><span>Source verification</span><b>{p.addr.startsWith("0x9F6b") ? "Sourcify ✓ (creation + runtime)" : "not yet verified"}</b></div>
            <div style={{ marginTop: 18, display: "grid", gridTemplateColumns: "1fr 1fr", gap: 18 }}>
              <div>
                <div className="rk" style={{ color: "var(--green)" }}>What this proves</div>
                <p className="small">{p.proves}</p>
                <div className="rk" style={{ color: "var(--red)", marginTop: 12 }}>What remains public</div>
                <p className="small">{p.public}</p>
              </div>
              <div>
                <div className="rk" style={{ color: "var(--teal)" }}>What remains encrypted</div>
                <p className="small">{p.encrypted}</p>
                <div className="rk" style={{ color: "var(--ink-3)", marginTop: 12 }}>What this does not prove</div>
                <p className="small">{p.notProves}</p>
              </div>
            </div>
            <div style={{ marginTop: 16, fontFamily: "var(--mono)", fontSize: 11.5, lineHeight: 2 }}>
              {p.txs.map(([k, h]) => (
                <div key={h} style={{ display: "flex", justifyContent: "space-between", gap: 14, borderBottom: "1px dashed rgba(107,98,82,.35)" }}>
                  <span style={{ color: "var(--ink-3)" }}>{k}</span>
                  <a style={{ color: "var(--teal)" }} href={`https://testnet.bscscan.com/tx/${h}`} target="_blank" rel="noreferrer">{h.slice(0, 14)}…{h.slice(-8)}</a>
                </div>
              ))}
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}
