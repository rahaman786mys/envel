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
import {
  AUCTION_STATE_META,
  CATEGORY_META,
  addressUrl,
  auctionState,
  byAddress,
  formatUnits6,
  txUrl,
} from "@/lib/evidence";
import {
  formatDuration,
  formatUtcDate,
  parseDurationSeconds,
  shortAddress,
  validateBid,
  validateQuantity,
} from "@/lib/format";
import { capsFor } from "@/lib/versions";

const PHASES = ["Open", "Closed", "Revealed", "Settled", "Failed", "Cancelled"] as const;
const fmt = (v?: bigint) => (v === undefined ? "…" : formatUnits(v, 6));
const fmt6 = (v?: bigint) => (v === undefined ? undefined : formatUnits6(v.toString()));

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
  const caps = capsFor(known?.version);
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

  /* ---------- derived presentation (source of truth: evidence + on-chain reads) ---------- */
  const completed = known?.category === "COMPLETED_AUCTION" || (phaseNum !== undefined && phaseNum >= 3);
  const knownBidCount = known ? known.transactions.filter((t) => t.label.startsWith("sealed bid")).length : undefined;
  const reserveDisplay =
    reservePrice !== undefined
      ? fmt6(reservePrice)
      : known?.parameters.reservePriceRaw
        ? formatUnits6(known.parameters.reservePriceRaw)
        : undefined;
  const clearingResolved = known ? known.settlement.settled || (phaseNum !== undefined && phaseNum >= 3 && !failed) : phaseNum !== undefined && phaseNum >= 3 && !failed;
  const clearingDisplay = failed
    ? "No sale"
    : clearingResolved
      ? clearingPrice !== undefined
        ? fmt6(clearingPrice)
        : formatUnits6(known?.settlement.clearingPriceRaw)
      : undefined;

  const stateKey = known ? auctionState(known) : undefined;
  const statusLabel = failed
    ? "Failed — refunds"
    : known && completed
      ? AUCTION_STATE_META[auctionState(known)].label
      : loading
        ? "Loading…"
        : unavailable
          ? "Status unavailable"
          : phaseName;

  const kicker = completed ? "Investor cockpit · Completed auction" : known ? "Investor cockpit · Live auction" : "Investor cockpit";
  const heading = completed ? "Inspect your completed auction." : known ? "Seal a bid in the Judge Auction." : "Auction cockpit.";
  const lead = completed && known
    ? `${known.title} — settlement evidence is on chain. Nothing is for sale here: review what is public, or connect a testnet wallet to decrypt only your own result.`
    : known
      ? "Mock assets on BNB testnet 97. Two encrypted inputs, one sealed bid, then only your own outcome is decryptable."
      : "This address is not a documented auction in the deployment record. Read-only on-chain status is shown where the RPC answers; nothing is substituted for it.";

  const closeLabel =
    closeTime !== undefined
      ? formatUtcDate(Number(closeTime))
      : known?.parameters.closeTime
        ? formatUtcDate(known.parameters.closeTime)
        : "Not recorded";

  const cliffS = cliffDuration !== undefined ? Number(cliffDuration) : parseDurationSeconds(known?.parameters.vesting?.cliff);
  const durS = vestingDuration !== undefined ? Number(vestingDuration) : parseDurationSeconds(known?.parameters.vesting?.duration);
  const vestStartS = vestingStart !== undefined ? Number(vestingStart) : known?.parameters.closeTime;

  const walletCapSupported = caps ? caps.walletCap : true;
  const capValue = walletCapSupported
    ? walletCap !== undefined
      ? walletCap.toString()
      : known?.parameters.walletCap ?? "…"
    : "None";

  const sealedCountDisplay = bidCount?.toString() ?? knownBidCount?.toString() ?? (loading ? "…" : unavailable ? "unavailable" : "0");
  const disconnectNote = !address;

  const capMeta = category ? CATEGORY_META[category] : undefined;

  return (
    <div className="r5-cockpit">
      <header className="r5-cockpit-head">
        <div>
          <div className="r5-eyebrow">{kicker}</div>
          <h1 className="h-display r5-cockpit-h1">{heading}</h1>
          <p className="r5-cockpit-lead">{lead}</p>
        </div>
        <div className="r5-cockpit-actions">
          {known?.category === "COMPLETED_AUCTION" && (
            <>
              <Link className="pbtn pbtn--wax r5-btn" href={`/settlement/?a=${known.address}`}>
                View settlement
              </Link>
              <Link className="pbtn pbtn--ink r5-btn" href={`/passport/?a=${known.address}`}>
                Open Passport
              </Link>
            </>
          )}
          {known?.category === "LIVE_AUCTION" && (
            <>
              <Link className="pbtn pbtn--ghost r5-btn" href={`/passport/?a=${known.address}`}>
                Open Passport
              </Link>
              <Link className="pbtn pbtn--ghost r5-btn" href={`/settlement/?a=${known.address}`}>
                Settlement Room
              </Link>
            </>
          )}
          {!known && (
            <Link className="pbtn pbtn--ghost r5-btn" href={`/app/?a=${AUCTION_ADDRESS}`}>
              Open the Judge Auction
            </Link>
          )}
        </div>
      </header>

      <section className={`r5-context ${known ? "" : "r5-context--unknown"}`} aria-label="Selected auction context">
        <div className="r5-context-cell r5-context-name">
          <span>Name</span>
          <b>{known?.title ?? "Undocumented address"}</b>
        </div>
        <div className="r5-context-cell">
          <span>Status</span>
          <b>
            <i className={`r5-dot ${stateKey === "OPEN" || phaseNum === 0 ? "is-open" : stateKey === "SETTLED" ? "is-done" : "is-idle"}`} aria-hidden="true" />
            {statusLabel}
          </b>
        </div>
        <div className="r5-context-cell">
          <span>Version</span>
          <b>{known ? known.version.toUpperCase() : "Not recorded"}</b>
        </div>
        <div className="r5-context-cell">
          <span>Closing</span>
          <b>{closeLabel}</b>
        </div>
        <div className="r5-context-cell r5-context-contract">
          <span>Contract</span>
          <b className="mono">
            {shortAddress(auctionAddr, 10, 6)}{" "}
            <a href={addressUrl(auctionAddr)} target="_blank" rel="noreferrer">
              BscScan ↗
            </a>
          </b>
        </div>
      </section>

      <div className="r5-stats">
        <div className="r5-stat">
          <div className="r5-stat-k">Sealed bids</div>
          <div className="r5-stat-v r5-tnum">{sealedCountDisplay}</div>
          <div className="r5-stat-s">one bid per wallet</div>
        </div>
        <div className="r5-stat">
          <div className="r5-stat-k">Reserve</div>
          <div className="r5-stat-v r5-tnum">
            {reserveDisplay ?? "…"}
            {reserveDisplay && <small>cUSDC</small>}
          </div>
          <div className="r5-stat-s">minimum valid bid</div>
        </div>
        <div className="r5-stat">
          <div className="r5-stat-k">Wallet cap</div>
          <div className="r5-stat-v r5-tnum">
            {capValue}
            {walletCapSupported && <small>tokens</small>}
          </div>
          <div className="r5-stat-s">{caps && !caps.walletCap ? `${caps.label} has no wallet cap` : "enforced inside FHE at claim"}</div>
        </div>
        <div className="r5-stat">
          <div className="r5-stat-k">Clearing price</div>
          <div className="r5-stat-v r5-tnum r5-stat-gold">
            {clearingDisplay ?? "Pending"}
            {clearingDisplay && clearingDisplay !== "No sale" && <small>cUSDC</small>}
          </div>
          <div className="r5-stat-s">{clearingDisplay ? "the only revealed number" : "no price is public before settlement"}</div>
        </div>
      </div>

      <div className="r5-cockpit-cols">
        <div className="r5-cockpit-main">
          <div className="r5-tabsbar">
            <div className="seg2 r5-seg" role="tablist" aria-label="Cockpit view">
              <button type="button" role="tab" aria-selected={tab === "public"} className={tab === "public" ? "on" : ""} onClick={() => setTab("public")}>
                Public view
              </button>
              <button type="button" role="tab" aria-selected={tab === "mine"} className={tab === "mine" ? "on" : ""} onClick={() => setTab("mine")}>
                My view
              </button>
            </div>
            {caps && <span className="r5-capnote">{caps.summary}</span>}
          </div>

          {tab === "public" ? (
            <div className="r5-panel" role="tabpanel" aria-label="Public view">
              <div className="r5-panel-title">What the public can see</div>
              <div className="r5-rows">
                <div className="r5-row"><span>Every bid price</span><span className="r5-enc">encrypted handle</span></div>
                {caps?.quantity !== false && (
                  <div className="r5-row"><span>Requested quantity</span><span className="r5-enc">encrypted handle</span></div>
                )}
                <div className="r5-row"><span>Running top-3 + leader indices</span><span className="r5-enc">encrypted handle</span></div>
                <div className="r5-row"><span>Winner list</span><span className="r5-visible">Not published · wallet activity remains public</span></div>
                <div className="r5-row">
                  <span>Clearing price (b3)</span>
                  <b className="r5-gold">
                    {clearingResolved && !failed ? "publicly decryptable · KMS proof verified" : "sealed until settlement"}
                  </b>
                </div>
                <div className="r5-row"><span>Bidder addresses · count · timing · wrap activity</span><b>Public</b></div>
                {caps?.walletCap !== false && known?.parameters.walletCap && (
                  <div className="r5-row"><span>Wallet cap</span><b>{known.parameters.walletCap} tokens · public rule</b></div>
                )}
                {caps?.vesting && (
                  <>
                    <div className="r5-row">
                      <span>Vesting schedule</span>
                      <b>
                        {vestStartS ? formatUtcDate(vestStartS) : "at close"} · cliff {cliffS !== undefined ? formatDuration(cliffS) : "…"} · duration{" "}
                        {durS !== undefined ? formatDuration(durS) : "…"}
                      </b>
                    </div>
                    <div className="r5-row"><span>Vested · claimed · claimable</span><span className="r5-enc">encrypted per bidder</span></div>
                  </>
                )}
              </div>

              <details className="r5-tech">
                <summary>Technical details</summary>
                <div className="r5-rows r5-rows--tech">
                  <div className="r5-row"><span>Allocation rule</span><b>{caps?.quantity === false ? "Winning bidders receive 1 unit (v1)" : "min(requested quantity, wallet cap) computed in FHE"}</b></div>
                  <div className="r5-row"><span>Ranking circuit</span><b>FHE.gt comparisons · encrypted top-3 · encrypted leader indices · constant circuit</b></div>
                  <div className="r5-row"><span>Winner selection</span><b>eq(index, l1|l2|l3) inside FHE — claim call and events identical for everyone</b></div>
                  <div className="r5-row"><span>Reveal path</span><b>requestReveal() opens one handle (b3); settle() verifies the KMS proof on chain</b></div>
                  {caps?.vesting && (
                    <div className="r5-row"><span>Vesting computation</span><b>Encrypted linear schedule · cliff {cliffS !== undefined ? formatDuration(cliffS) : "…"} · duration {durS !== undefined ? formatDuration(durS) : "…"}</b></div>
                  )}
                  <div className="r5-row"><span>Source verification</span><b>{known ? (known.sourceVerification === "verified" ? "Sourcify ✓ (creation + runtime)" : "Not yet verified on Sourcify") : "Not recorded"}</b></div>
                </div>
              </details>
            </div>
          ) : (
            <div className="r5-panel" role="tabpanel" aria-label="My view">
              {!address ? (
                <>
                  <div className="r5-panel-title">Connect a wallet to see your own outcome</div>
                  <p className="r5-panel-note">
                    Without a wallet this cockpit stays read-only: <b>Public view</b> shows everything above. A throwaway
                    testnet wallet with a little tBNB is all that is needed. Never use a wallet holding real funds.
                  </p>
                  <div className="r5-connect">
                    {connectors.map((c) => (
                      <button key={c.uid} type="button" className="pbtn pbtn--gold r5-btn" onClick={() => connect({ connector: c })}>
                        Connect {c.name}
                      </button>
                    ))}
                  </div>
                  <div className="r5-hint">
                    Setup guide and faucet notes: <Link href="/docs">open the docs</Link>. Connecting never sends a
                    transaction and never reveals a bid.
                  </div>
                </>
              ) : (
                <>
                  {!onChain && (
                    <button type="button" className="pbtn pbtn--ghost r5-btn" onClick={() => switchChain({ chainId: BSC_TESTNET.id })}>
                      Switch to BNB Smart Chain Testnet (97)
                    </button>
                  )}

                  {completed ? (
                    <div className="r5-doneview">
                      <div className="r5-panel-title">Your position in this completed auction</div>
                      <p className="r5-panel-note">
                        {hasBid === undefined
                          ? "Checking this wallet's participation on chain…"
                          : hasBid
                            ? "This wallet sealed a bid. Claim and decrypt only what belongs to it — nothing becomes public."
                            : "No sealed bid from this wallet was found in this auction."}
                      </p>
                      <div className="r5-actions">
                        {hasBid && (
                          <button type="button" className="pbtn pbtn--ghost r5-btn" disabled={busy} onClick={() => decryptOwn([myBidHandle as `0x${string}`], ["bid"])}>
                            Decrypt my bid
                          </button>
                        )}
                        {hasBid && !claimed && (
                          <button type="button" className="pbtn pbtn--gold r5-btn" disabled={busy} onClick={claimNow}>
                            Claim my result
                          </button>
                        )}
                        {claimed && (
                          <>
                            <button type="button" className="pbtn pbtn--ghost r5-btn" disabled={busy || !myAllocHandle} onClick={() => decryptOwn([myAllocHandle as `0x${string}`], ["alloc"])}>
                              Decrypt my allocation
                            </button>
                            <button type="button" className="pbtn pbtn--ghost r5-btn" disabled={busy || !myRefundHandle} onClick={() => decryptOwn([myRefundHandle as `0x${string}`], ["refund"])}>
                              Decrypt my refund
                            </button>
                            {caps?.vesting && (
                              <>
                                <button type="button" className="pbtn pbtn--ghost r5-btn" disabled={busy || !myClaimableHandle} onClick={() => decryptOwn([myClaimableHandle as `0x${string}`], ["claimable"])}>
                                  Decrypt claimable amount
                                </button>
                                <button type="button" className="pbtn pbtn--gold r5-btn" disabled={busy || !!fullyClaimed} onClick={claimVestedNow}>
                                  {fullyClaimed ? "Fully claimed" : "Claim vested amount"}
                                </button>
                              </>
                            )}
                          </>
                        )}
                      </div>
                    </div>
                  ) : (
                    <>
                      <div className="steps2 r5-steps">
                        <div className={`step2 ${step1 ? "done" : ""}`}>
                          <div className="sn">Step 1 {step1 ? "✓" : ""}</div>
                          <div className="st">Prepare funds</div>
                          <button type="button" className="pbtn pbtn--ghost pbtn--sm" disabled={busy} onClick={mintMock}>
                            {usdcBalance !== undefined ? `Mint (${formatUnits(usdcBalance, 6)} USDC)` : "Mint mock USDC"}
                          </button>
                        </div>
                        <div className={`step2 ${step2 ? "done" : ""}`}>
                          <div className="sn">Step 2 {step2 ? "✓" : ""}</div>
                          <div className="st">Wrap to cUSDC</div>
                          <button type="button" className="pbtn pbtn--ghost pbtn--sm" disabled={busy || !step1} onClick={wrapMock}>
                            {step2 ? "Wrapped ✓" : "Wrap 25"}
                          </button>
                        </div>
                        <div className={`step2 ${step3 ? "done" : ""}`}>
                          <div className="sn">Step 3 {step3 ? "✓" : ""}</div>
                          <div className="st">Seal quantity</div>
                          <button type="button" className="pbtn pbtn--ghost pbtn--sm" disabled={busy || phaseNum !== 0 || step3 || step4} onClick={commitQty}>
                            {step3 ? "Sealed ✓" : "Encrypt + commit"}
                          </button>
                        </div>
                        <div className={`step2 ${step4 ? "done" : ""}`}>
                          <div className="sn">Step 4 {step4 ? "✓" : ""}</div>
                          <div className="st">Seal price</div>
                          <button type="button" className="pbtn pbtn--gold pbtn--sm" disabled={busy || phaseNum !== 0 || !step3 || step4} onClick={sealBid}>
                            {step4 ? "Sealed" : "Encrypt + bid"}
                          </button>
                        </div>
                      </div>

                      <div className="bid2 r5-bid">
                        <input
                          value={qty}
                          onChange={(e) => setQty(e.target.value)}
                          inputMode="numeric"
                          placeholder="Requested quantity (tokens)"
                          aria-label="Requested quantity in tokens"
                          aria-invalid={!qtyValidation.ok}
                        />
                        <button type="button" className="pbtn pbtn--ghost" disabled={busy || phaseNum !== 0 || step3 || !qtyValidation.ok} onClick={commitQty}>
                          Seal quantity
                        </button>
                      </div>
                      {!qtyValidation.ok && <div className="field-error" role="alert">{qtyValidation.error}</div>}

                      <div className="bid2 r5-bid">
                        <input
                          value={amount}
                          onChange={(e) => setAmount(e.target.value)}
                          inputMode="decimal"
                          placeholder="Bid price in cUSDC"
                          aria-label="Bid price in cUSDC"
                          aria-invalid={!bidValidation.ok}
                        />
                        <button type="button" className="pbtn pbtn--gold" disabled={busy || phaseNum !== 0 || !step3 || step4 || !bidValidation.ok} onClick={sealBid}>
                          {step4 ? "Already sealed" : `Seal ${amount || "0"} cUSDC`}
                        </button>
                      </div>
                      {!bidValidation.ok && <div className="field-error" role="alert">{bidValidation.error}</div>}

                      <div className="r5-hint">
                        Price and quantity are sealed separately because each encrypted input is verified against the
                        receiving contract. Wallet cap: {capValue} tokens per wallet, applied inside FHE at claim.
                        Public sees that you bid, plus wrap amounts if you wrap right before bidding. A successful sale
                        needs at least <b>three qualifying bids at or above the reserve</b>; otherwise it settles as
                        failed and every bidder is fully refunded.
                      </div>

                      <div className="r5-actions">
                        {step4 && (
                          <button type="button" className="pbtn pbtn--ghost r5-btn" disabled={busy} onClick={() => decryptOwn([myBidHandle as `0x${string}`], ["bid"])}>
                            Decrypt my bid
                          </button>
                        )}
                        {phaseNum === 1 && (
                          <button type="button" className="pbtn pbtn--gold r5-btn" disabled={busy} onClick={requestRevealNow}>
                            Request reveal (1 handle)
                          </button>
                        )}
                        {phaseNum === 2 && (
                          <button type="button" className="pbtn pbtn--gold r5-btn" disabled={busy} onClick={settleNow}>
                            Fetch KMS proof and settle
                          </button>
                        )}
                        {phaseNum !== undefined && phaseNum >= 3 && (
                          <>
                            {hasBid && !claimed && (
                              <button type="button" className="pbtn pbtn--gold r5-btn" disabled={busy} onClick={claimNow}>
                                Claim my result
                              </button>
                            )}
                            {claimed && (
                              <>
                                <button type="button" className="pbtn pbtn--ghost r5-btn" disabled={busy || !myAllocHandle} onClick={() => decryptOwn([myAllocHandle as `0x${string}`], ["alloc"])}>
                                  Decrypt my allocation
                                </button>
                                <button type="button" className="pbtn pbtn--ghost r5-btn" disabled={busy || !myRefundHandle} onClick={() => decryptOwn([myRefundHandle as `0x${string}`], ["refund"])}>
                                  Decrypt my refund
                                </button>
                                <button type="button" className="pbtn pbtn--ghost r5-btn" disabled={busy || !myClaimableHandle} onClick={() => decryptOwn([myClaimableHandle as `0x${string}`], ["claimable"])}>
                                  Decrypt claimable amount
                                </button>
                                <button type="button" className="pbtn pbtn--gold pbtn--sm" disabled={busy || !!fullyClaimed} onClick={claimVestedNow}>
                                  {fullyClaimed ? "Fully claimed" : "Claim vested amount"}
                                </button>
                              </>
                            )}
                          </>
                        )}
                      </div>
                    </>
                  )}

                  <div className="r5-result">
                    <div className="r5-result-k">Your private result · decrypted only by your wallet</div>
                    <div className="r5-result-grid">
                      <div><span>Sale status</span><b>{statusLabel}</b></div>
                      <div><span>Clearing price</span><b>{clearingDisplay && clearingDisplay !== "No sale" ? `${clearingDisplay} cUSDC (public)` : failed ? "No sale" : "Pending settlement"}</b></div>
                      <div><span>Your bid</span><b>{privateVals.bid ?? "not decrypted"}</b></div>
                      <div><span>Your requested quantity</span><b>{caps?.quantity === false ? "not part of this version" : "not decrypted"}</b></div>
                      <div><span>Your allocation</span><b>{privateVals.alloc ?? "not decrypted"}</b></div>
                      <div><span>Your refund</span><b>{privateVals.refund ?? "not decrypted"}</b></div>
                      <div><span>Vesting position</span><b>{caps?.vesting ? (fullyClaimed ? "fully claimed" : "active / encrypted") : "not part of this version"}</b></div>
                      <div><span>Claimable now</span><b>{caps?.vesting ? privateVals.claimable ?? "not decrypted" : "not part of this version"}</b></div>
                    </div>
                  </div>
                </>
              )}
            </div>
          )}

          {status && (
            <div className="r5-status" role="status">
              {status}
            </div>
          )}
        </div>

        <aside className="r5-cockpit-side" aria-label="Your activity and privacy boundaries">
          <section className="r5-sidecard">
            <div className="r5-sidecard-k">Your activity</div>
            {disconnectNote ? (
              <>
                <p className="r5-side-p">No wallet connected. This page is read-only until you open <b>My view</b>.</p>
                <button type="button" className="r5-sidebtn" onClick={() => setTab("mine")}>
                  Open My view to connect →
                </button>
              </>
            ) : (
              <dl className="r5-sidefacts">
                <div><dt>Wallet</dt><dd className="mono">{shortAddress(address, 8, 6)}</dd></div>
                <div><dt>Sealed bid</dt><dd>{hasBid === undefined ? "checking…" : hasBid ? "Yes — sealed" : "No bid from this wallet"}</dd></div>
                <div><dt>Result claimed</dt><dd>{claimed === undefined ? "checking…" : claimed ? "Yes" : "Not yet"}</dd></div>
                {caps?.vesting && <div><dt>Vesting</dt><dd>{fullyClaimed === undefined ? "checking…" : fullyClaimed ? "Fully claimed" : "Active / encrypted"}</dd></div>}
                <div><dt>Private balances</dt><dd>Decrypt in My view — never shown publicly</dd></div>
              </dl>
            )}
          </section>

          <section className="r5-sidecard">
            <div className="r5-sidecard-k">Privacy boundaries</div>
            <div className="r5-bound r5-bound--public">
              <b>Public</b>
              <p>Wallet addresses, timing, bid count, wrap activity, contract rules and the clearing price after settlement.</p>
            </div>
            <div className="r5-bound r5-bound--private">
              <b>Confidential</b>
              <p>Bid prices, requested quantities, allocations, refunds and vesting balances — decryptable only by the bidder.</p>
            </div>
            <p className="r5-side-note">
              Winner list: the contract does not publish one. Wallet activity remains public, and small auctions may
              allow observers to infer outcomes. Confidential, not anonymous.
            </p>
          </section>

          <section className="r5-sidecard">
            <div className="r5-sidecard-k">Public transaction references</div>
            {known?.settlement.requestRevealTx && (
              <a className="r5-txref" href={txUrl(known.settlement.requestRevealTx)} target="_blank" rel="noreferrer">
                <span>requestReveal</span>
                <code>{shortAddress(known.settlement.requestRevealTx, 10, 6)} ↗</code>
              </a>
            )}
            {known?.settlement.settleTx && (
              <a className="r5-txref" href={txUrl(known.settlement.settleTx)} target="_blank" rel="noreferrer">
                <span>settle · KMS proof</span>
                <code>{shortAddress(known.settlement.settleTx, 10, 6)} ↗</code>
              </a>
            )}
            <a className="r5-txref" href={addressUrl(auctionAddr)} target="_blank" rel="noreferrer">
              <span>Auction contract</span>
              <code>{shortAddress(auctionAddr, 8, 6)} ↗</code>
            </a>
            {!known?.settlement.settleTx && (
              <p className="r5-side-note">
                {known?.category === "LIVE_AUCTION"
                  ? "No settlement transaction exists yet — this auction is still open. After close, requestReveal and settle are recorded here."
                  : "No settlement transaction is recorded for this address."}
              </p>
            )}
            {known && (
              <Link className="r5-sidebtn" href={`/passport/?a=${known.address}`}>
                Open the public Passport →
              </Link>
            )}
          </section>
        </aside>
      </div>

      <div className="r5-cockpit-links">
        <span>Switch record:</span>
        <a href={`?a=${DEMO_SETTLED_AUCTION}`}>v1 completed record · 7.10 cUSDC</a>
        <a href={`?a=${AUCTION_ADDRESS}`}>Judge Auction · open</a>
        <Link href="/settlement">Settlement Room</Link>
        <Link href="/proof">Proof page</Link>
      </div>
    </div>
  );
}
