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
import { CATEGORY_META, byAddress } from "@/lib/evidence";
import { validateBid, validateQuantity } from "@/lib/format";

const PHASES = ["Open", "Closed", "Revealed", "Settled", "Failed", "Cancelled"] as const;
const fmt = (v?: bigint) => (v === undefined ? "…" : formatUnits(v, 6));

function humanError(e: any): string {
  const m = String(e?.shortMessage || e?.message || e || "");
  const s = m.toLowerCase();
  if (s.includes("user rejected") || s.includes("rejected the request")) return "You rejected the request in your wallet.";
  if (s.includes("insufficient") && s.includes("balance")) return "Not enough mock cUSDC for this bid. Mint and wrap more first.";
  if (s.includes("already sealed") || s.includes("alreadybid")) return "This wallet already sealed a bid in this sale.";
  if (s.includes("auctionclosed") || s.includes("closed")) return "This sale is closed — bidding is no longer possible.";
  if (s.includes("quantitymissing")) return "Seal your quantity before sealing your price.";
  if (s.includes("alreadyclaimed")) return "Already claimed for this wallet.";
  if (s.includes("notsettled")) return "The sale has not been settled yet.";
  if (s.includes("chain mismatch") || s.includes("wrong chain")) return "Wrong network. Switch to BNB Smart Chain Testnet (97).";
  if (s.includes("wallet not connected")) return "Connect a wallet first.";
  if (s.includes("hcu")) return "The network's FHE compute budget is busy. Retry in a moment.";
  if (s.includes("timeout")) return "The network was slow. Check BscScan before retrying.";
  return m.length > 220 ? m.slice(0, 220) + "…" : m || "Something went wrong.";
}

export function AuctionRoom() {
  const { address, chainId, connector } = useAccount();
  const { connect, connectors } = useConnect();
  const { switchChain } = useSwitchChain();
  const { data: walletClient } = useWalletClient();
  const { writeContractAsync } = useWriteContract();
  const publicClient = usePublicClient();

  const [auctionAddr, setAuctionAddr] = useState<`0x${string}`>(AUCTION_ADDRESS);
  useEffect(() => {
    const q = new URLSearchParams(window.location.search).get("a");
    if (q && /^0x[0-9a-fA-F]{40}$/.test(q)) setAuctionAddr(q as `0x${string}`);
  }, []);

  const onChain = chainId === BSC_TESTNET.id;
  const auction = { address: auctionAddr, abi: auctionAbi } as const;

  const { data: phase, refetch: refetchPhase, isError: phaseError } = useReadContract({ ...auction, functionName: "phase" });
  const { data: bidCount, refetch: refetchCount } = useReadContract({ ...auction, functionName: "bidCount" });
  const { data: clearingPrice } = useReadContract({ ...auction, functionName: "clearingPrice" });
  const { data: reservePrice } = useReadContract({ ...auction, functionName: "reservePrice" });
  const { data: closeTime } = useReadContract({ ...auction, functionName: "closeTime" });
  const { data: failed } = useReadContract({ ...auction, functionName: "failed" });
  const { data: walletCap } = useReadContract({ ...auction, functionName: "walletCap" });
  const { data: hasBid, refetch: refetchHasBid } = useReadContract({
    ...auction, functionName: "hasBid", args: address ? [address] : undefined, query: { enabled: !!address },
  });
  const { data: qtyCommitted, refetch: refetchQty } = useReadContract({
    ...auction, functionName: "quantityCommitted", args: address ? [address] : undefined, query: { enabled: !!address },
  });
  const { data: claimed } = useReadContract({
    ...auction, functionName: "claimed", args: address ? [address] : undefined, query: { enabled: !!address },
  });
  const { data: myBidHandle } = useReadContract({
    ...auction, functionName: "bidOf", args: address ? [address] : undefined, query: { enabled: !!address },
  });
  const { data: myRefundHandle } = useReadContract({
    ...auction, functionName: "refundOf", args: address ? [address] : undefined, query: { enabled: !!address },
  });
  const { data: myAllocHandle } = useReadContract({
    ...auction, functionName: "allocationOf", args: address ? [address] : undefined, query: { enabled: !!address },
  });
  const { data: myClaimableHandle, refetch: refetchClaimable } = useReadContract({
    ...auction, functionName: "claimableOf", args: address ? [address] : undefined, query: { enabled: !!address },
  });
  const { data: fullyClaimed, refetch: refetchFully } = useReadContract({
    ...auction, functionName: "fullyClaimed", args: address ? [address] : undefined, query: { enabled: !!address },
  });
  const { data: vestingStart } = useReadContract({ ...auction, functionName: "vestingStart" });
  const { data: cliffDuration } = useReadContract({ ...auction, functionName: "cliffDuration" });
  const { data: vestingDuration } = useReadContract({ ...auction, functionName: "vestingDuration" });
  const { data: usdcBalance, refetch: refetchUsdc } = useReadContract({
    address: USDCMOCK_ADDRESS, abi: usdcMockAbi, functionName: "balanceOf", args: address ? [address] : undefined, query: { enabled: !!address },
  });
  const { data: cusdcBalance, refetch: refetchCusdc } = useReadContract({
    address: CUSDC_ADDRESS, abi: cusdcAbi, functionName: "confidentialBalanceOf", args: address ? [address] : undefined, query: { enabled: !!address },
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
  const [privateVals, setPrivateVals] = useState<{ bid?: string; alloc?: string; refund?: string; claimable?: string }>({});

  const phaseNum = phase !== undefined ? Number(phase) : undefined;
  const phaseName = phaseNum !== undefined ? PHASES[phaseNum] ?? "?" : "…";
  const known = byAddress(auctionAddr);
  const category = known?.category ?? (phaseNum !== undefined ? (phaseNum >= 3 ? "COMPLETED_AUCTION" : "LIVE_AUCTION") : undefined);
  const loading = phaseNum === undefined && !phaseError;
  const unavailable = phaseError;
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

  async function run(label: string, fn: () => Promise<void>) {
    setBusy(true);
    setStatus(label);
    try {
      await fn();
    } catch (e: any) {
      setStatus(humanError(e));
    } finally {
      setBusy(false);
    }
  }

  const mintMock = () => run("Minting mock USDC…", async () => {
    if (!address) throw new Error("wallet not connected");
    await ensureChain();
    const h = await writeContractAsync({ address: USDCMOCK_ADDRESS, abi: usdcMockAbi, functionName: "mint", args: [address, 25_000_000n] });
    await publicClient?.waitForTransactionReceipt({ hash: h });
    await refetchUsdc();
    setMinted(true);
    setStatus("Minted 25 mock USDC. This is a public transaction.");
  });

  const wrapMock = () => run("Wrapping mock USDC to cUSDC…", async () => {
    if (!address) throw new Error("wallet not connected");
    await ensureChain();
    const h1 = await writeContractAsync({ address: USDCMOCK_ADDRESS, abi: usdcMockAbi, functionName: "approve", args: [CUSDC_ADDRESS, 25_000_000n] });
    await publicClient?.waitForTransactionReceipt({ hash: h1 });
    const h2 = await writeContractAsync({ address: CUSDC_ADDRESS, abi: cusdcAbi, functionName: "wrap", args: [address, 25_000_000n] } as any);
    await publicClient?.waitForTransactionReceipt({ hash: h2 });
    await refetchUsdc();
    await refetchCusdc();
    setWrapped(true);
    setStatus("Wrapped 25 USDC to cUSDC. Wrap amounts are public.");
  });

  const commitQty = () => run("Encrypting your quantity…", async () => {
    if (!address || !walletClient) throw new Error("wallet not connected");
    await ensureChain();
    const sdk = await getZamaSdk({ account: address, ethereum: ethereum() });
    const { handle, proof } = await sdk.encryptQuantity(BigInt(qty || "0"), auctionAddr);
    setStatus("Waiting for wallet confirmation (quantity)…");
    const h = await writeContractAsync({ ...auction, functionName: "commitQuantity", args: [handle, proof] });
    await publicClient?.waitForTransactionReceipt({ hash: h });
    await refetchQty();
    setStatus("Quantity sealed ✓ — only you and the contract can read it.");
  });

  const sealBid = () => run("Encrypting your bid in the browser…", async () => {
    if (!address || !walletClient) throw new Error("wallet not connected");
    await ensureChain();
    const sdk = await getZamaSdk({ account: address, ethereum: ethereum() });
    const { handle, proof } = await sdk.encryptBid(amountWei);
    setStatus("Waiting for wallet confirmation (price)…");
    const h = await writeContractAsync({
      address: CUSDC_ADDRESS, abi: cusdcAbi, functionName: "confidentialTransferAndCall", args: [auctionAddr, handle, proof, "0x"],
    });
    await publicClient?.waitForTransactionReceipt({ hash: h });
    await refetchCount();
    await refetchHasBid();
    setStatus("Sealed bid submitted ✓ — the contract received a ciphertext handle, not a number.");
  });

  const decryptOwn = (handles: (`0x${string}` | undefined)[], keys: ("bid" | "alloc" | "refund" | "claimable")[]) =>
    run("Decrypting privately (free signature, no transaction)…", async () => {
      if (!address) throw new Error("wallet not connected");
      const sdk = await getZamaSdk({ account: address, ethereum: ethereum() });
      const valid = handles.filter(Boolean) as `0x${string}`[];
      if (!valid.length) throw new Error("nothing to decrypt yet");
      const vals = await sdk.decryptOwn(valid);
      const next: any = { ...privateVals };
      keys.forEach((k, i) => {
        const h = handles[i];
        if (h && vals[h] !== undefined) next[k] = formatUnits(vals[h], k === "bid" || k === "refund" ? 6 : 0);
      });
      setPrivateVals(next);
      setStatus("Decrypted for your wallet only. Nothing was published.");
    });

  const requestRevealNow = () => run("Requesting the reveal…", async () => {
    await ensureChain();
    const h = await writeContractAsync({ ...auction, functionName: "requestReveal" });
    await publicClient?.waitForTransactionReceipt({ hash: h });
    await refetchPhase();
    setStatus("Reveal requested: only b3 is now publicly decryptable.");
  });

  const settleNow = () => run("Reading the clearing price from the KMS…", async () => {
    if (!address) throw new Error("wallet not connected");
    await ensureChain();
    const sdk = await getZamaSdk({ account: address, ethereum: ethereum() });
    const handle = await publicClient?.readContract({ ...auction, functionName: "b3Handle" });
    const { clear, abiEncodedClearValues, decryptionProof } = await sdk.decryptPublic(handle as `0x${string}`);
    setStatus(`KMS returned ${formatUnits(clear, 6)} cUSDC. Submitting the proof…`);
    const h = await writeContractAsync({ ...auction, functionName: "settle", args: [abiEncodedClearValues, decryptionProof] });
    await publicClient?.waitForTransactionReceipt({ hash: h });
    await refetchPhase();
    setStatus(`Settled at ${formatUnits(clear, 6)} cUSDC. The KMS proof was verified on-chain.`);
  });

  const claimNow = () => run("Claiming…", async () => {
    if (!address) throw new Error("wallet not connected");
    await ensureChain();
    const h = await writeContractAsync({ ...auction, functionName: "claim" });
    await publicClient?.waitForTransactionReceipt({ hash: h });
    setStatus("Claimed. Same call and events as every bidder; only you can decrypt the result.");
  });

  const claimVestedNow = () => run("Claiming vested amount…", async () => {
    if (!address) throw new Error("wallet not connected");
    await ensureChain();
    const h = await writeContractAsync({ ...auction, functionName: "claimVested" });
    await publicClient?.waitForTransactionReceipt({ hash: h });
    await refetchClaimable();
    await refetchFully();
    setStatus("Vested claim recorded. Decrypt your claimable amount to see it.");
  });

  const [tab, setTab] = useState<"public" | "mine">("public");
  const qtyValidation = validateQuantity(qty, 0);
  const bidValidation = validateBid(amount, 6, reservePrice);
  const step1 = minted || (usdcBalance !== undefined && usdcBalance > 0n);
  const step2 = wrapped || !!cusdcBalance;
  const step3 = !!qtyCommitted;
  const step4 = !!hasBid;

  return (
    <div className="room2">
      <div className="room2-head">
        <div>
          <div className="flex">
            <span className="envel-kicker" style={{ color: "var(--gold-2)" }}>Investor cockpit · sealed-bid allocation</span>
            {category && <span className={`pchip ${CATEGORY_META[category].tone}`}>{CATEGORY_META[category].label}</span>}
          </div>
          <div className="room2-title">{known?.title ?? "ENVEL Auction"}</div>
          <div className="room2-addr">
            {auctionAddr.slice(0, 10)}…{auctionAddr.slice(-6)} · BSC testnet 97 ·{" "}
            <a href={`https://testnet.bscscan.com/address/${auctionAddr}`} target="_blank" rel="noreferrer">BscScan ↗</a>
          </div>
        </div>
        <div className="room2-phase">
          <span className={`phase2 ${phaseNum === 0 ? "open" : ""}`}><span className="dot" />{loading ? "Loading auction status…" : unavailable ? "Current status unavailable" : phaseName}</span>
          <span className="room2-count">{phaseNum === 0 ? `closes in ${countdown}` : phaseNum !== undefined ? "closed" : ""}</span>
        </div>
      </div>

      <div className="stat2-grid">
        <div className="stat2"><div className="stat2-k">Sealed bids</div><div className="stat2-v">{bidCount?.toString() ?? "…"}</div><div className="stat2-s">one bid per wallet</div></div>
        <div className="stat2"><div className="stat2-k">Reserve</div><div className="stat2-v">{fmt(reservePrice)}<small>cUSDC</small></div><div className="stat2-s">minimum valid bid</div></div>
        <div className="stat2"><div className="stat2-k">Clearing price (b3)</div><div className="stat2-v gold">{phaseNum !== undefined && phaseNum >= 3 && !failed ? fmt(clearingPrice) : "🔒 sealed"}<small>cUSDC</small></div><div className="stat2-s">the only revealed number</div></div>
        <div className="stat2"><div className="stat2-k">Winners</div><div className="stat2-v teal">never named</div><div className="stat2-s">claim is winner-blind</div></div>
      </div>

      <div className="seg2">
        <button className={tab === "public" ? "on" : ""} onClick={() => setTab("public")}>Public view</button>
        <button className={tab === "mine" ? "on teal" : ""} onClick={() => setTab("mine")}>My view</button>
      </div>

      {tab === "public" ? (
        <div className="panel2">
          <div className="obs2"><span>Every bid amount</span><span className="enc2">encrypted handle</span></div>
          <div className="obs2"><span>Requested quantities</span><span className="enc2">encrypted handle</span></div>
          <div className="obs2"><span>Running top-3 + leader indices</span><span className="enc2">encrypted handle</span></div>
          <div className="obs2"><span>Winner identities</span><b style={{ color: "#7fd6dd" }}>never named</b></div>
          <div className="obs2"><span>Clearing price b3</span><b style={{ color: "var(--gold-2)" }}>{phaseNum !== undefined && phaseNum >= 2 ? "publicly decryptable (KMS)" : "sealed until close"}</b></div>
          <div className="obs2"><span>Bidder addresses / count / timing</span><b>public</b></div>
          <div className="obs2"><span>Vesting schedule (start / cliff / duration)</span><b>{vestingStart ? new Date(Number(vestingStart) * 1000).toLocaleDateString() : "…"} / {cliffDuration?.toString() ?? "…"}s / {vestingDuration?.toString() ?? "…"}s</b></div>
          <div className="obs2"><span>Vested / claimed / claimable</span><span className="enc2">encrypted per bidder</span></div>
        </div>
      ) : (
        <div className="panel2">
          {!address ? (
            <>
              <div className="connect2">
                {connectors.map((c) => (
                  <button key={c.uid} className="pbtn pbtn--gold" onClick={() => connect({ connector: c })}>Connect {c.name}</button>
                ))}
              </div>
              <div className="hint2">Use a throwaway testnet wallet with a little tBNB. Never a wallet holding real funds. <Link href="/docs" style={{ color: "var(--gold-2)" }}>Setup guide</Link></div>
            </>
          ) : (
            <>
              {!onChain && (
                <button className="pbtn pbtn--ghost" onClick={() => switchChain({ chainId: BSC_TESTNET.id })}>Switch to BSC testnet (97)</button>
              )}

              <div className="steps2">
                <div className={`step2 ${step1 ? "done" : ""}`}>
                  <div className="sn">Step 1 {step1 ? "✓" : ""}</div>
                  <div className="st">Prepare funds</div>
                  <button className="pbtn pbtn--ghost pbtn--sm" disabled={busy} onClick={mintMock}>
                    {usdcBalance !== undefined ? `Mint (${formatUnits(usdcBalance, 6)} USDC)` : "Mint mock USDC"}
                  </button>
                </div>
                <div className={`step2 ${step2 ? "done" : ""}`}>
                  <div className="sn">Step 2 {step2 ? "✓" : ""}</div>
                  <div className="st">Wrap to cUSDC</div>
                  <button className="pbtn pbtn--ghost pbtn--sm" disabled={busy || !step1} onClick={wrapMock}>
                    {step2 ? "Wrapped ✓" : "Wrap 25"}
                  </button>
                </div>
                <div className={`step2 ${step3 ? "done" : ""}`}>
                  <div className="sn">Step 3 {step3 ? "✓" : ""}</div>
                  <div className="st">Seal quantity</div>
                  <button className="pbtn pbtn--ghost pbtn--sm" disabled={busy || phaseNum !== 0 || step3 || step4} onClick={commitQty}>
                    {step3 ? "Sealed ✓" : "Encrypt + commit"}
                  </button>
                </div>
                <div className={`step2 ${step4 ? "done" : ""}`}>
                  <div className="sn">Step 4 {step4 ? "✓" : ""}</div>
                  <div className="st">Seal price</div>
                  <button className="pbtn pbtn--gold pbtn--sm" disabled={busy || phaseNum !== 0 || !step3 || step4} onClick={sealBid}>
                    {step4 ? "Sealed" : "Encrypt + bid"}
                  </button>
                </div>
              </div>

              <div className="bid2">
                <input value={qty} onChange={(e) => setQty(e.target.value)} inputMode="numeric" placeholder="Requested quantity (tokens)" aria-label="Requested quantity in tokens" aria-invalid={!qtyValidation.ok} />
                <button className="pbtn pbtn--ghost" disabled={busy || phaseNum !== 0 || step3 || !qtyValidation.ok} onClick={commitQty}>Seal quantity</button>
              </div>
              {!qtyValidation.ok && <div className="field-error" role="alert">{qtyValidation.error}</div>}

              <div className="bid2">
                <input value={amount} onChange={(e) => setAmount(e.target.value)} inputMode="decimal" placeholder="Bid price in cUSDC" aria-label="Bid price in cUSDC" aria-invalid={!bidValidation.ok} />
                <button className="pbtn pbtn--gold" disabled={busy || phaseNum !== 0 || !step3 || step4 || !bidValidation.ok} onClick={sealBid}>
                  {step4 ? "Already sealed" : `Seal ${amount || "0"} cUSDC`}
                </button>
              </div>
              {!bidValidation.ok && <div className="field-error" role="alert">{bidValidation.error}</div>}

              <div className="hint2">
                Price and quantity are sealed separately because each encrypted input must be verified against the
                receiving contract. Wallet cap: {walletCap?.toString() ?? "…"} tokens per wallet, applied inside FHE at claim.
                Public sees: that you bid; wrap amounts if you wrap right before bidding.
                A successful sale needs at least <b>three qualifying bids at or above the reserve</b>; otherwise it settles as failed and every bidder is fully refunded.
              </div>

              <div className="actions2">
                {step4 && <button className="pbtn pbtn--ghost pbtn--sm" disabled={busy} onClick={() => decryptOwn([myBidHandle as `0x${string}`], ["bid"])}>Decrypt my bid</button>}
                {phaseNum === 1 && <button className="pbtn pbtn--gold pbtn--sm" disabled={busy} onClick={requestRevealNow}>Request reveal (1 handle)</button>}
                {phaseNum === 2 && <button className="pbtn pbtn--gold pbtn--sm" disabled={busy} onClick={settleNow}>Fetch KMS proof and settle</button>}
                {phaseNum !== undefined && phaseNum >= 3 && (
                  <>
                    {hasBid && !claimed && <button className="pbtn pbtn--gold pbtn--sm" disabled={busy} onClick={claimNow}>Claim my result</button>}
                    {claimed && (
                      <>
                        <button className="pbtn pbtn--ghost pbtn--sm" disabled={busy || !myAllocHandle} onClick={() => decryptOwn([myAllocHandle as `0x${string}`], ["alloc"])}>Decrypt my allocation</button>
                        <button className="pbtn pbtn--ghost pbtn--sm" disabled={busy || !myRefundHandle} onClick={() => decryptOwn([myRefundHandle as `0x${string}`], ["refund"])}>Decrypt my refund</button>
                        <button className="pbtn pbtn--ghost pbtn--sm" disabled={busy || !myClaimableHandle} onClick={() => decryptOwn([myClaimableHandle as `0x${string}`], ["claimable"])}>Decrypt claimable amount</button>
                        <button className="pbtn pbtn--gold pbtn--sm" disabled={busy || !!fullyClaimed} onClick={claimVestedNow}>{fullyClaimed ? "Fully claimed" : "Claim vested amount"}</button>
                      </>
                    )}
                  </>
                )}
              </div>

              <div className="result2">
                <div className="big" style={{ color: "var(--gold-2)" }}>YOUR PRIVATE RESULT</div>
                <div>Sale status: <b>{phaseName}</b></div>
                <div>Clearing price: <b>{phaseNum !== undefined && phaseNum >= 3 && !failed ? fmt(clearingPrice) + " cUSDC (public)" : "sealed"}</b></div>
                <div>Your bid: <b>{privateVals.bid ?? "decrypt privately"}</b></div>
                <div>Your requested quantity: <b>decrypt privately</b></div>
                <div>Your allocation: <b>{privateVals.alloc ?? "decrypt privately"}</b></div>
                <div>Your refund: <b>{privateVals.refund ?? "decrypt privately"}</b></div>
                <div>Your vesting position: <b>{fullyClaimed ? "fully claimed" : "active / encrypted"}</b></div>
                <div>Claimable now: <b>{privateVals.claimable ?? "decrypt privately"}</b></div>
              </div>
            </>
          )}
        </div>
      )}

      {status && <div className="status2">{status}</div>}

      <div className="room2-links">
        <a href={`?a=${DEMO_SETTLED_AUCTION}`}>View settled 5-bid demo</a>
        <a href={`?a=${AUCTION_ADDRESS}`}>Judge Auction v3</a>
        <Link href="/proof">Proof page</Link>
        <Link href="/settlement">Settlement Room</Link>
      </div>
    </div>
  );
}
