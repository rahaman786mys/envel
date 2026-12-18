"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useAccount, useConnect, useSwitchChain, useWalletClient, useWriteContract, useReadContract, usePublicClient } from "wagmi";
import { formatUnits } from "viem";
import {
  AUCTION_ADDRESS,
  DEMO_SETTLED_AUCTION,
  BSC_TESTNET,
  CUSDC_ADDRESS,
  USDCMOCK_ADDRESS,
  auctionAbi,
  cusdcAbi,
  usdcMockAbi,
} from "@/lib/config";
import { getZamaSdk } from "@/lib/zama";

const PHASES = ["Open", "Closed", "Revealed", "Settled", "Failed", "Cancelled"] as const;
const fmt = (v?: bigint) => (v === undefined ? "…" : formatUnits(v, 6));

export function AuctionRoom() {
  const { address, chainId, connector } = useAccount();
  const { connect, connectors } = useConnect();
  const { switchChain } = useSwitchChain();
  const { data: walletClient } = useWalletClient();
  const { writeContractAsync } = useWriteContract();
  const publicClient = usePublicClient();

  // Any auction can be viewed with ?a=0x... (static site, no server routing)
  const [auctionAddr, setAuctionAddr] = useState<`0x${string}`>(AUCTION_ADDRESS);
  useEffect(() => {
    const q = new URLSearchParams(window.location.search).get("a");
    if (q && /^0x[0-9a-fA-F]{40}$/.test(q)) setAuctionAddr(q as `0x${string}`);
  }, []);

  const onChain = chainId === BSC_TESTNET.id;
  const auction = { address: auctionAddr, abi: auctionAbi } as const;

  const { data: phase, refetch: refetchPhase } = useReadContract({ ...auction, functionName: "phase" });
  const { data: bidCount, refetch: refetchCount } = useReadContract({ ...auction, functionName: "bidCount" });
  const { data: clearingPrice } = useReadContract({ ...auction, functionName: "clearingPrice" });
  const { data: reservePrice } = useReadContract({ ...auction, functionName: "reservePrice" });
  const { data: closeTime } = useReadContract({ ...auction, functionName: "closeTime" });
  const { data: failed } = useReadContract({ ...auction, functionName: "failed" });
  const { data: hasBid, refetch: refetchHasBid } = useReadContract({
    ...auction,
    functionName: "hasBid",
    args: address ? [address] : undefined,
    query: { enabled: !!address },
  });
  const { data: claimed } = useReadContract({
    ...auction,
    functionName: "claimed",
    args: address ? [address] : undefined,
    query: { enabled: !!address },
  });
  const { data: myBidHandle } = useReadContract({
    ...auction,
    functionName: "bidOf",
    args: address ? [address] : undefined,
    query: { enabled: !!address },
  });
  const { data: myRefundHandle } = useReadContract({
    ...auction,
    functionName: "refundOf",
    args: address ? [address] : undefined,
    query: { enabled: !!address },
  });
  const { data: myAllocHandle } = useReadContract({
    ...auction,
    functionName: "allocationOf",
    args: address ? [address] : undefined,
    query: { enabled: !!address },
  });
  const { data: usdcBalance, refetch: refetchUsdc } = useReadContract({
    address: USDCMOCK_ADDRESS,
    abi: usdcMockAbi,
    functionName: "balanceOf",
    args: address ? [address] : undefined,
    query: { enabled: !!address },
  });
  const { refetch: refetchCusdc } = useReadContract({
    address: CUSDC_ADDRESS,
    abi: cusdcAbi,
    functionName: "confidentialBalanceOf",
    args: address ? [address] : undefined,
    query: { enabled: !!address },
  });

  const [now, setNow] = useState<number>(() => Math.floor(Date.now() / 1000));
  useEffect(() => {
    const t = setInterval(() => setNow(Math.floor(Date.now() / 1000)), 1000);
    return () => clearInterval(t);
  }, []);
  const remaining = closeTime ? Math.max(0, Number(closeTime) - now) : 0;
  const countdown = `${Math.floor(remaining / 3600)}h ${Math.floor((remaining % 3600) / 60)}m ${remaining % 60}s`;

  const [amount, setAmount] = useState("6.00");
  const [status, setStatus] = useState<string>("");
  const [busy, setBusy] = useState(false);
  const [myBidClear, setMyBidClear] = useState<string>("");
  const [myOutcome, setMyOutcome] = useState<{ refund?: bigint; alloc?: bigint }>({});
  const [publicClear, setPublicClear] = useState<string>("");

  const phaseName = phase !== undefined ? PHASES[Number(phase)] ?? "?" : "…";
  const amountWei = useMemo(() => {
    try {
      const [i, f = ""] = amount.split(".");
      return BigInt(i || "0") * 1_000_000n + BigInt((f + "000000").slice(0, 6));
    } catch {
      return 0n;
    }
  }, [amount]);

  const ethereum = () => (connector as any)?.getProvider?.() ?? (window as any).ethereum;

  async function ensureChain() {
    if (!onChain) await switchChain({ chainId: BSC_TESTNET.id });
  }

  async function mintMock() {
    if (!address) return;
    setBusy(true);
    try {
      await ensureChain();
      const h = await writeContractAsync({ address: USDCMOCK_ADDRESS, abi: usdcMockAbi, functionName: "mint", args: [address, 25_000_000n] });
      await publicClient?.waitForTransactionReceipt({ hash: h });
      await refetchUsdc();
      setStatus("Minted 25 mock USDC");
    } catch (e: any) {
      setStatus(e.shortMessage || e.message);
    } finally {
      setBusy(false);
    }
  }

  async function wrapMock() {
    if (!address) return;
    setBusy(true);
    try {
      await ensureChain();
      const h1 = await writeContractAsync({ address: USDCMOCK_ADDRESS, abi: usdcMockAbi, functionName: "approve", args: [CUSDC_ADDRESS, 25_000_000n] });
      await publicClient?.waitForTransactionReceipt({ hash: h1 });
      const h2 = await writeContractAsync({ address: CUSDC_ADDRESS, abi: cusdcAbi, functionName: "wrap", args: [address, 25_000_000n] } as any);
      await publicClient?.waitForTransactionReceipt({ hash: h2 });
      await refetchUsdc();
      await refetchCusdc();
      setStatus("Wrapped 25 USDC to cUSDC");
    } catch (e: any) {
      setStatus(e.shortMessage || e.message);
    } finally {
      setBusy(false);
    }
  }

  async function sealBid() {
    if (!address || !walletClient) return;
    setBusy(true);
    try {
      await ensureChain();
      const sdk = await getZamaSdk({ account: address, ethereum: ethereum() });
      setStatus("Encrypting in your browser…");
      const { handle, proof } = await sdk.encryptBid(amountWei);
      setStatus("Waiting for wallet signature…");
      const h = await writeContractAsync({
        address: CUSDC_ADDRESS,
        abi: cusdcAbi,
        functionName: "confidentialTransferAndCall",
        args: [auctionAddr, handle, proof, "0x"],
      });
      await publicClient?.waitForTransactionReceipt({ hash: h });
      setStatus(`Sealed ✓ (${h.slice(0, 10)}…)`);
      await refetchCount();
      await refetchHasBid();
    } catch (e: any) {
      setStatus(e.shortMessage || e.message);
    } finally {
      setBusy(false);
    }
  }

  async function decryptMine() {
    if (!address || !myBidHandle || !connector) return;
    setBusy(true);
    try {
      const sdk = await getZamaSdk({ account: address, ethereum: ethereum() });
      const vals = await sdk.decryptOwn([myBidHandle as `0x${string}`]);
      setMyBidClear(formatUnits(vals[myBidHandle as string], 6));
      setStatus("Decrypted your own bid (no transaction)");
    } catch (e: any) {
      setStatus(e.shortMessage || e.message);
    } finally {
      setBusy(false);
    }
  }

  async function requestRevealNow() {
    setBusy(true);
    try {
      await ensureChain();
      const h = await writeContractAsync({ ...auction, functionName: "requestReveal" });
      await publicClient?.waitForTransactionReceipt({ hash: h });
      await refetchPhase();
      setStatus("Reveal requested: only b3 is now publicly decryptable");
    } catch (e: any) {
      setStatus(e.shortMessage || e.message);
    } finally {
      setBusy(false);
    }
  }

  async function settleNow() {
    if (!address || !connector) return;
    setBusy(true);
    try {
      await ensureChain();
      const sdk = await getZamaSdk({ account: address, ethereum: ethereum() });
      setStatus("Reading the clearing price from the KMS…");
      const handle = await publicClient?.readContract({ ...auction, functionName: "b3Handle" });
      const { clear, abiEncodedClearValues, decryptionProof } = await sdk.decryptPublic(handle as `0x${string}`);
      setPublicClear(formatUnits(clear, 6));
      const h = await writeContractAsync({ ...auction, functionName: "settle", args: [abiEncodedClearValues, decryptionProof] });
      await publicClient?.waitForTransactionReceipt({ hash: h });
      await refetchPhase();
      setStatus(`Settled at ${formatUnits(clear, 6)} cUSDC`);
    } catch (e: any) {
      setStatus(e.shortMessage || e.message);
    } finally {
      setBusy(false);
    }
  }

  async function claimNow() {
    if (!address || !connector) return;
    setBusy(true);
    try {
      await ensureChain();
      const h = await writeContractAsync({ ...auction, functionName: "claim" });
      await publicClient?.waitForTransactionReceipt({ hash: h });
      const sdk = await getZamaSdk({ account: address, ethereum: ethereum() });
      const handles = [myRefundHandle, myAllocHandle].filter(Boolean) as `0x${string}`[];
      const vals = await sdk.decryptOwn(handles);
      setMyOutcome({
        refund: myRefundHandle ? vals[myRefundHandle as string] : undefined,
        alloc: myAllocHandle ? vals[myAllocHandle as string] : undefined,
      });
      setStatus("Claimed. Only you can decrypt your outcome.");
    } catch (e: any) {
      setStatus(e.shortMessage || e.message);
    } finally {
      setBusy(false);
    }
  }

  const [tab, setTab] = useState<"public" | "mine">("public");

  return (
    <div className="envel-card" style={{ padding: 26 }}>
      <div style={{ display: "flex", justifyContent: "space-between", gap: 16, flexWrap: "wrap", alignItems: "center" }}>
        <div>
          <div className="envel-kicker">Sealed-bid allocation · 3 blocks</div>
          <h2 style={{ margin: "8px 0 4px", fontSize: 34, letterSpacing: "-.02em" }}>ENVEL Auction</h2>
          <div style={{ fontFamily: "var(--envel-font-mono)", fontSize: 12, color: "var(--envel-dim)" }}>
            {auctionAddr.slice(0, 10)}…{auctionAddr.slice(-6)} · BSC testnet 97
          </div>
        </div>
        <div style={{ textAlign: "right" }}>
          <span className="envel-chip envel-chip--amber">{phaseName}</span>
          <div style={{ marginTop: 8, fontFamily: "var(--envel-font-mono)", fontSize: 13, color: "var(--envel-muted)" }}>
            {Number(phase) === 0 ? `closes in ${countdown}` : "closed"}
          </div>
        </div>
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))", gap: 12, marginTop: 20 }}>
        <div className="envel-card" style={{ padding: 14 }}>
          <div className="envel-kicker" style={{ fontSize: 10 }}>Sealed bids</div>
          <div style={{ fontSize: 30, fontWeight: 800, marginTop: 4 }}>{bidCount?.toString() ?? "…"}</div>
        </div>
        <div className="envel-card" style={{ padding: 14 }}>
          <div className="envel-kicker" style={{ fontSize: 10 }}>Reserve</div>
          <div style={{ fontSize: 30, fontWeight: 800, marginTop: 4 }}>{fmt(reservePrice)} <span style={{ fontSize: 13, color: "var(--envel-dim)" }}>cUSDC</span></div>
        </div>
        <div className="envel-card envel-card--amber" style={{ padding: 14 }}>
          <div className="envel-kicker" style={{ fontSize: 10 }}>Clearing price (b3)</div>
          <div style={{ fontSize: 30, fontWeight: 800, marginTop: 4, color: "var(--envel-amber)" }}>
            {Number(phase) >= 3 && !failed ? `${fmt(clearingPrice)}` : "🔒 sealed"} <span style={{ fontSize: 13, color: "var(--envel-dim)" }}>cUSDC</span>
          </div>
        </div>
        <div className="envel-card" style={{ padding: 14 }}>
          <div className="envel-kicker" style={{ fontSize: 10 }}>Winners</div>
          <div style={{ fontSize: 30, fontWeight: 800, marginTop: 4, color: "var(--envel-cyan)" }}>never named</div>
        </div>
      </div>

      <div style={{ display: "flex", gap: 8, marginTop: 20 }}>
        <button className={`envel-btn ${tab === "public" ? "envel-btn--primary" : "envel-btn--ghost"}`} onClick={() => setTab("public")}>Public view</button>
        <button className={`envel-btn ${tab === "mine" ? "envel-btn--cyan" : "envel-btn--ghost"}`} onClick={() => setTab("mine")}>My view</button>
      </div>

      {tab === "public" ? (
        <div style={{ marginTop: 16, fontFamily: "var(--envel-font-mono)", fontSize: 13, color: "var(--envel-muted)", lineHeight: 1.9 }}>
          <div style={{ display: "flex", justifyContent: "space-between" }}><span>every bid amount</span><span className="envel-encrypted">encrypted handle</span></div>
          <div style={{ display: "flex", justifyContent: "space-between" }}><span>running top-3 + leader indices</span><span className="envel-encrypted">encrypted handle</span></div>
          <div style={{ display: "flex", justifyContent: "space-between" }}><span>winner identities</span><span style={{ color: "var(--envel-cyan)" }}>never named</span></div>
          <div style={{ display: "flex", justifyContent: "space-between" }}><span>clearing price b3</span><span style={{ color: "var(--envel-amber)" }}>{Number(phase) >= 2 ? "publicly decryptable (KMS)" : "sealed until close"}</span></div>
          <div style={{ display: "flex", justifyContent: "space-between" }}><span>bidder addresses / count / timing</span><span>public</span></div>
          {publicClear && <div style={{ marginTop: 8, color: "var(--envel-green)" }}>KMS proof verified on-chain → clearing {publicClear} cUSDC</div>}
        </div>
      ) : (
        <div style={{ marginTop: 16 }}>
          {!address ? (
            <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
              {connectors.map((c) => (
                <button key={c.uid} className="envel-btn envel-btn--primary" onClick={() => connect({ connector: c })}>Connect {c.name}</button>
              ))}
            </div>
          ) : (
            <>
              {!onChain && (
                <button className="envel-btn envel-btn--ghost" onClick={() => switchChain({ chainId: BSC_TESTNET.id })}>Switch to BSC testnet (97)</button>
              )}
              <div style={{ display: "flex", gap: 8, marginTop: 12, flexWrap: "wrap" }}>
                <button className="envel-btn envel-btn--ghost" disabled={busy} onClick={mintMock}>1 · Mint mock USDC ({usdcBalance !== undefined ? formatUnits(usdcBalance, 6) : "…"})</button>
                <button className="envel-btn envel-btn--ghost" disabled={busy} onClick={wrapMock}>2 · Wrap to cUSDC</button>
              </div>
              <div style={{ display: "flex", gap: 8, marginTop: 12 }}>
                <input className="envel-input" value={amount} onChange={(e) => setAmount(e.target.value)} inputMode="decimal" />
                <button className="envel-btn envel-btn--primary" disabled={busy || Number(phase) !== 0 || hasBid} onClick={sealBid}>
                  {hasBid ? "Already sealed" : "3 · Seal my bid"}
                </button>
              </div>
              <div className="envel-footer-legal" style={{ marginTop: 8 }}>Public sees: that you bid. If you wrap right before bidding, the wrap amount is public — wrap ahead in uniform chunks when possible.</div>

              <div style={{ display: "flex", gap: 8, marginTop: 16, flexWrap: "wrap" }}>
                {hasBid && <button className="envel-btn envel-btn--ghost" disabled={busy} onClick={decryptMine}>Decrypt my bid (free signature)</button>}
                {Number(phase) >= 1 && Number(phase) <= 2 && (
                  <>
                    {Number(phase) === 1 && <button className="envel-btn envel-btn--cyan" disabled={busy} onClick={requestRevealNow}>Request reveal (1 handle)</button>}
                    {Number(phase) === 2 && <button className="envel-btn envel-btn--cyan" disabled={busy} onClick={settleNow}>Fetch KMS proof and settle</button>}
                  </>
                )}
                {Number(phase) >= 3 && hasBid && !claimed && <button className="envel-btn envel-btn--primary" disabled={busy} onClick={claimNow}>Claim and reveal my result</button>}
              </div>

              {myBidClear && <div style={{ marginTop: 12, fontFamily: "var(--envel-font-mono)", fontSize: 13 }}>Your sealed bid: <b style={{ color: "var(--envel-amber)" }}>{myBidClear} cUSDC</b> (only you see this)</div>}
              {(myOutcome.refund !== undefined || myOutcome.alloc !== undefined) && (
                <div style={{ marginTop: 10, padding: 12, borderRadius: 10, border: "1px solid var(--envel-line)", fontFamily: "var(--envel-font-mono)", fontSize: 13 }}>
                  Your result: {myOutcome.alloc === 1n ? "WON 1 allocation block" : "NOT SELECTED"} · refund {myOutcome.refund !== undefined ? formatUnits(myOutcome.refund, 6) : "…"} cUSDC
                  <div style={{ color: "var(--envel-dim)", marginTop: 4 }}>Same claim call and events as everyone else; only your wallet decrypts this.</div>
                </div>
              )}
            </>
          )}
        </div>
      )}

      {status && (
        <div style={{ marginTop: 16, padding: "10px 12px", borderRadius: 10, border: "1px solid var(--envel-line)", fontFamily: "var(--envel-font-mono)", fontSize: 12, color: "var(--envel-muted)" }}>
          {status}
        </div>
      )}

      <div style={{ marginTop: 18, display: "flex", gap: 14, flexWrap: "wrap", fontFamily: "var(--envel-font-mono)", fontSize: 11, color: "var(--envel-dim)" }}>
        <a href={`?a=${DEMO_SETTLED_AUCTION}`}>View settled 5-bid demo →</a>
        <a href={`?a=${AUCTION_ADDRESS}`}>Judge Auction →</a>
        <Link href="/proof/">Proof page →</Link>
        <a href={`https://testnet.bscscan.com/address/${auctionAddr}`} target="_blank" rel="noreferrer">BscScan ↗</a>
      </div>
    </div>
  );
}

