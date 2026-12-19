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
  const { data: walletCap } = useReadContract({ ...auction, functionName: "walletCap" });
  const { data: closeTime } = useReadContract({ ...auction, functionName: "closeTime" });
  const { data: failed } = useReadContract({ ...auction, functionName: "failed" });
  const { data: hasBid, refetch: refetchHasBid } = useReadContract({
    ...auction,
    functionName: "hasBid",
    args: address ? [address] : undefined,
    query: { enabled: !!address },
  });
  const { data: qtyCommitted, refetch: refetchQty } = useReadContract({
    ...auction,
    functionName: "quantityCommitted",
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
  const { data: vestingStart } = useReadContract({ ...auction, functionName: "vestingStart" });
  const { data: cliffDuration } = useReadContract({ ...auction, functionName: "cliffDuration" });
  const { data: vestingDuration } = useReadContract({ ...auction, functionName: "vestingDuration" });
  const { data: fullyClaimed, refetch: refetchFullyClaimed } = useReadContract({
    ...auction,
    functionName: "fullyClaimed",
    args: address ? [address] : undefined,
    query: { enabled: !!address },
  });
  const { data: claimableHandle, refetch: refetchClaimable } = useReadContract({
    ...auction,
    functionName: "claimableOf",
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
  const { data: cusdcBalance, refetch: refetchCusdc } = useReadContract({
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
  const countdown = `${Math.floor(remaining / 86400)}d ${Math.floor((remaining % 86400) / 3600)}h ${Math.floor((remaining % 3600) / 60)}m ${remaining % 60}s`;

  const [amount, setAmount] = useState("6.00");
  const [qty, setQty] = useState("100");
  const [status, setStatus] = useState<string>("");
  const [busy, setBusy] = useState(false);
  const [minted, setMinted] = useState(false);
  const [wrapped, setWrapped] = useState(false);
  const [myBidClear, setMyBidClear] = useState<string>("");
  const [myOutcome, setMyOutcome] = useState<{ refund?: bigint; alloc?: bigint }>({});
  const [vestedClear, setVestedClear] = useState<string>("");
  const [publicClear, setPublicClear] = useState<string>("");

  const phaseNum = phase !== undefined ? Number(phase) : undefined;
  const phaseName = phaseNum !== undefined ? PHASES[phaseNum] ?? "?" : "…";
  const phaseClass = phaseNum === 0 ? "open" : phaseNum !== undefined && phaseNum >= 3 ? "settled" : "closed";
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
      setMinted(true);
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
      setWrapped(true);
      setStatus("Wrapped 25 USDC to cUSDC");
    } catch (e: any) {
      setStatus(e.shortMessage || e.message);
    } finally {
      setBusy(false);
    }
  }

  async function commitQty() {
    if (!address || !walletClient) return;
    setBusy(true);
    try {
      await ensureChain();
      const sdk = await getZamaSdk({ account: address, ethereum: ethereum() });
      setStatus("Encrypting your quantity…");
      const { handle, proof } = await sdk.encryptQuantity(BigInt(qty || "0"), auctionAddr);
      const h = await writeContractAsync({ ...auction, functionName: "commitQuantity", args: [handle, proof] });
      await publicClient?.waitForTransactionReceipt({ hash: h });
      await refetchQty();
      setStatus("Quantity sealed ✓ (only you and the contract can read it)");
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

  async function claimVestedNow() {
    if (!address || !connector) return;
    setBusy(true);
    try {
      await ensureChain();
      const h = await writeContractAsync({ ...auction, functionName: "claimVested" });
      await publicClient?.waitForTransactionReceipt({ hash: h });
      await refetchClaimable();
      await refetchFullyClaimed();
      // private decrypt of the freshly stored claimable amount
      const sdk = await getZamaSdk({ account: address, ethereum: ethereum() });
      const handle = await publicClient?.readContract({ ...auction, functionName: "claimableOf", args: [address] });
      if (handle) {
        const vals = await sdk.decryptOwn([handle as `0x${string}`]);
        setVestedClear(formatUnits(vals[handle as string] ?? 0n, 0));
      }
      setStatus("Vested claim done. Only you can decrypt the amount.");
    } catch (e: any) {
      setStatus(e.shortMessage || e.message);
    } finally {
      setBusy(false);
    }
  }

  async function decryptClaimable() {
    if (!address || !connector || !claimableHandle) return;
    setBusy(true);
    try {
      const sdk = await getZamaSdk({ account: address, ethereum: ethereum() });
      const vals = await sdk.decryptOwn([claimableHandle as `0x${string}`]);
      setVestedClear(formatUnits(vals[claimableHandle as string] ?? 0n, 0));
      setStatus("Decrypted privately (no transaction).");
    } catch (e: any) {
      setStatus(e.shortMessage || e.message);
    } finally {
      setBusy(false);
    }
  }

  const [tab, setTab] = useState<"public" | "mine">("public");
  const step1Done = minted || (usdcBalance !== undefined && usdcBalance > 0n);
  const step2Done = wrapped;
  const step3Done = !!qtyCommitted;
  const step4Done = !!hasBid;

  return (
    <div className="room">
      <div className="room-head">
        <div>
          <div className="envel-kicker">Sealed-bid allocation · 3 blocks</div>
          <div className="room-title">ENVEL Auction</div>
          <div className="room-addr">
            {auctionAddr.slice(0, 10)}…{auctionAddr.slice(-6)} · BSC testnet 97 ·{" "}
            <a href={`https://testnet.bscscan.com/address/${auctionAddr}`} target="_blank" rel="noreferrer">BscScan ↗</a>
          </div>
        </div>
        <div className="room-phase">
          <span className={`phase-pill ${phaseClass}`}><span className="dot" />{phaseName}</span>
          <span className="room-count">{phaseNum === 0 ? `closes in ${countdown}` : "closed"}</span>
        </div>
      </div>

      <div className="stat-grid">
        <div className="stat">
          <div className="stat-k">Sealed bids</div>
          <div className="stat-v">{bidCount?.toString() ?? "…"}</div>
          <div className="stat-s">one bid per wallet</div>
        </div>
        <div className="stat">
          <div className="stat-k">Reserve</div>
          <div className="stat-v">{fmt(reservePrice)}<small>cUSDC</small></div>
          <div className="stat-s">minimum valid bid</div>
        </div>
        <div className="stat amber">
          <div className="stat-k">Clearing price (b3)</div>
          <div className="stat-v">{phaseNum !== undefined && phaseNum >= 3 && !failed ? fmt(clearingPrice) : "🔒 sealed"}<small>cUSDC</small></div>
          <div className="stat-s">the only revealed number</div>
        </div>
        <div className="stat cyan">
          <div className="stat-k">Winners</div>
          <div className="stat-v">never named</div>
          <div className="stat-s">claim is winner-blind</div>
        </div>
      </div>

      <div className="seg">
        <button className={tab === "public" ? "on" : ""} onClick={() => setTab("public")}>Public view</button>
        <button className={`${tab === "mine" ? "on cyan" : ""}`} onClick={() => setTab("mine")}>My view</button>
      </div>

      {tab === "public" ? (
        <div className="panel">
          <div className="obs-row"><span>every bid amount</span><span className="envel-encrypted">encrypted handle</span></div>
          <div className="obs-row"><span>running top-3 + leader indices</span><span className="envel-encrypted">encrypted handle</span></div>
          <div className="obs-row"><span>winner identities</span><b style={{ color: "var(--envel-cyan)" }}>never named</b></div>
          <div className="obs-row"><span>clearing price b3</span><b style={{ color: "var(--envel-amber)" }}>{phaseNum !== undefined && phaseNum >= 2 ? "publicly decryptable (KMS)" : "sealed until close"}</b></div>
          <div className="obs-row"><span>bidder addresses / count / timing</span><b>public</b></div>
          <div className="obs-row">
            <span>vesting schedule (start / cliff / duration)</span>
            <b>
              {vestingStart !== undefined ? new Date(Number(vestingStart) * 1000).toLocaleDateString() : "…"} / {cliffDuration !== undefined ? Number(cliffDuration) : "…"}s / {vestingDuration !== undefined ? Number(vestingDuration) : "…"}s
            </b>
          </div>
          <div className="obs-row"><span>vested, claimed, claimable amounts</span><span className="envel-encrypted">encrypted per bidder</span></div>
          {publicClear && <div className="obs-row"><span>KMS proof verified on-chain</span><b style={{ color: "var(--envel-green)" }}>clearing {publicClear} cUSDC</b></div>}
        </div>
      ) : (
        <div className="panel">
          {!address ? (
            <>
              <div className="connect-grid">
                {connectors.map((c) => (
                  <button key={c.uid} className="envel-btn envel-btn--primary" onClick={() => connect({ connector: c })}>Connect {c.name}</button>
                ))}
              </div>
              <div className="wallet-note">Use a throwaway testnet wallet with a little tBNB. Never a wallet holding real funds.</div>
            </>
          ) : (
            <>
              {!onChain && (
                <button className="envel-btn envel-btn--ghost" onClick={() => switchChain({ chainId: BSC_TESTNET.id })}>Switch to BSC testnet (97)</button>
              )}

              <div className="steps">
                <div className={`step ${step1Done ? "done" : ""}`}>
                  <div className="sn">Step 1 {step1Done ? "✓" : ""}</div>
                  <div className="st">Mint mock USDC</div>
                  <button className="envel-btn envel-btn--ghost" disabled={busy} onClick={mintMock}>
                    {usdcBalance !== undefined ? `${formatUnits(usdcBalance, 6)} USDC` : "Mint 25"}
                  </button>
                </div>
                <div className={`step ${step2Done ? "done" : ""}`}>
                  <div className="sn">Step 2 {step2Done ? "✓" : ""}</div>
                  <div className="st">Wrap to cUSDC</div>
                  <button className="envel-btn envel-btn--ghost" disabled={busy || !step1Done} onClick={wrapMock}>
                    {cusdcBalance ? "Wrapped ✓" : "Wrap 25"}
                  </button>
                </div>
                <div className={`step ${step3Done ? "done" : ""}`}>
                  <div className="sn">Step 3 {step3Done ? "✓" : ""}</div>
                  <div className="st">Seal quantity</div>
                  <button className="envel-btn envel-btn--ghost" disabled={busy || (phaseNum !== undefined && phaseNum !== 0) || step4Done || step3Done} onClick={commitQty}>
                    {step3Done ? "Sealed ✓" : "Commit"}
                  </button>
                </div>
                <div className={`step ${step4Done ? "done" : ""}`}>
                  <div className="sn">Step 4 {step4Done ? "✓" : ""}</div>
                  <div className="st">Seal price</div>
                  <button className="envel-btn envel-btn--primary" disabled={busy || (phaseNum !== undefined && phaseNum !== 0) || !step3Done || step4Done} onClick={sealBid}>
                    {step4Done ? "Sealed" : "Seal"}
                  </button>
                </div>
              </div>

              <div className="bid-row">
                <input className="envel-input" value={qty} onChange={(e) => setQty(e.target.value)} inputMode="numeric" placeholder="Requested quantity (tokens)" />
                <button className="envel-btn envel-btn--ghost" disabled={busy || (phaseNum !== undefined && phaseNum !== 0) || step3Done} onClick={commitQty}>
                  Seal quantity
                </button>
              </div>

              <div className="bid-row">
                <input className="envel-input" value={amount} onChange={(e) => setAmount(e.target.value)} inputMode="decimal" placeholder="Bid amount in cUSDC" />
                <button className="envel-btn envel-btn--primary" disabled={busy || (phaseNum !== undefined && phaseNum !== 0) || !step3Done || step4Done} onClick={sealBid}>
                  {step4Done ? "Already sealed" : `Seal ${amount || "0"} cUSDC`}
                </button>
              </div>
              <div className="bid-hint">
                Public sees: that you bid. If you wrap right before bidding, the wrap amount is public. Wallet cap: {walletCap !== undefined ? walletCap.toString() : "…"} tokens per wallet, applied inside FHE at claim.
              </div>

              <div className="actions">
                {step3Done && <button className="envel-btn envel-btn--ghost" disabled={busy} onClick={decryptMine}>Decrypt my bid (free signature)</button>}
                {phaseNum === 1 && <button className="envel-btn envel-btn--cyan" disabled={busy} onClick={requestRevealNow}>Request reveal (1 handle)</button>}
                {phaseNum === 2 && <button className="envel-btn envel-btn--cyan" disabled={busy} onClick={settleNow}>Fetch KMS proof and settle</button>}
                {phaseNum !== undefined && phaseNum >= 3 && hasBid && !claimed && (
                  <button className="envel-btn envel-btn--primary" disabled={busy} onClick={claimNow}>Claim and reveal my result</button>
                )}
              </div>

              {myBidClear && (
                <div className="result-card">
                  Your sealed bid: <b style={{ color: "var(--envel-amber)" }}>{myBidClear} cUSDC</b>
                  <div style={{ color: "var(--envel-dim)" }}>Only your wallet can decrypt this.</div>
                </div>
              )}
              {(myOutcome.refund !== undefined || myOutcome.alloc !== undefined) && (
                <div className={`result-card ${myOutcome.alloc !== undefined && myOutcome.alloc > 0n ? "win" : "lose"}`}>
                  <div className="big" style={{ color: myOutcome.alloc !== undefined && myOutcome.alloc > 0n ? "var(--envel-green)" : "var(--envel-amber)" }}>
                    {myOutcome.alloc !== undefined && myOutcome.alloc > 0n
                      ? `You won ${myOutcome.alloc.toString()} allocation tokens`
                      : "Not selected"}
                  </div>
                  Refund: {myOutcome.refund !== undefined ? formatUnits(myOutcome.refund, 6) : "…"} cUSDC
                  <div style={{ color: "var(--envel-dim)", marginTop: 4 }}>
                    Same claim call and events as everyone else; only your wallet decrypts this.
                  </div>
                </div>
              )}

              {claimed && (
                <div className="result-card">
                  <div className="big" style={{ color: "var(--envel-amber-light)" }}>Confidential vesting</div>
                  <div style={{ color: "var(--envel-muted)" }}>
                    Schedule is public: starts {vestingStart !== undefined ? new Date(Number(vestingStart) * 1000).toLocaleString() : "…"} ·
                    cliff {cliffDuration !== undefined ? Number(cliffDuration) : "…"}s · duration {vestingDuration !== undefined ? Number(vestingDuration) : "…"}s
                  </div>
                  <div style={{ marginTop: 6 }}>
                    Your allocation, claimed amount and claimable amount are encrypted.{" "}
                    <b style={{ color: "var(--envel-amber)" }}>{vestedClear ? `${vestedClear} claimable (decrypted by you)` : "Decrypt to view privately."}</b>
                  </div>
                  <div className="actions">
                    <button className="envel-btn envel-btn--ghost" disabled={busy || !claimableHandle} onClick={decryptClaimable}>Decrypt my claimable</button>
                    <button className="envel-btn envel-btn--primary" disabled={busy || fullyClaimed} onClick={claimVestedNow}>
                      {fullyClaimed ? "Fully claimed" : "Claim vested"}
                    </button>
                  </div>
                  <div style={{ color: "var(--envel-dim)", marginTop: 6 }}>
                    The seller never sees your vesting balance; only you can decrypt it.
                  </div>
                </div>
              )}
            </>
          )}
        </div>
      )}

      {status && <div className="status-line">{status}</div>}

      <div className="room-links">
        <a href={`?a=${DEMO_SETTLED_AUCTION}`}>View settled 5-bid demo →</a>
        <a href={`?a=${AUCTION_ADDRESS}`}>Judge Auction →</a>
        <Link href="/proof/">Proof page →</Link>
        <a href={`https://testnet.bscscan.com/address/${auctionAddr}`} target="_blank" rel="noreferrer">BscScan ↗</a>
      </div>
    </div>
  );
}
