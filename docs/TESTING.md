# ENVEL testing

## Local (offline, TestFhevm emulator)

```bash
cd contracts
forge soldeer install
forge test -vv
```

- `test/EnvelAuction.t.sol` — lifecycle, economics, ties, double bid, seller bid, unfunded bid, failed auction, emergency refund.
- `test/EnvelAuction.adversarial.t.sol` — settle/claim guards, replay, allowlist, constructor guards, ACL boundaries (seller/auditor/bidder/outsider), "only b3 is publicly decryptable", HCU snapshot.
- `test/EnvelAuction.load.t.sol` — 12-bidder full-lifecycle load test: 12 bids -> settle -> 12 claims -> vested claim, escrow conservation, and constant-circuit HCU checks (bid HCU identical for all 12 bidders; claim HCU identical for winners and losers). It uses `disableHCUDepthLimit()` so the emulator's single-test scaffold does not trip the depth cap; per-transaction HCU metering stays active.
- `test/mocks/MockConfidentialToken.sol` mirrors the deployed cUSDCMock semantics observed on chain 97 (callback returns an encrypted accept flag; rejected amounts return to sender; actual received amount).
- `test/mocks/AclProbe.sol` reads `FHE.isAllowed` / `FHE.isPubliclyDecryptable` for ACL assertions.

## Fork (real chain 97 state)

`test/ForkDebug.t.sol` replays an SDK-generated encrypted input against the real cUSDCMock on a BSC testnet fork:

```bash
BSC_RPC=https://bsc-testnet-rpc.publicnode.com forge test --match-contract ForkDebug -vvvv
```

This proved the real receiver callback contract: the token calls `onConfidentialTransferReceived`, requires the returned encrypted accept flag to be ACL-allowed to the receiver, and refunds rejected amounts. It requires the encrypted input fixture from `scripts/enc_dump.js` (SDK-generated, bound to the cUSDC contract + user).

## Live on BSC testnet 97

- Deploy: `contracts/script/Deploy.s.sol` with env params; addresses in `contracts/deployments/97.json`.
- Node helpers: `scripts/seal.js` (sealed bid), `scripts/settle.js` (requestReveal → public decrypt b3 → settle), `scripts/claim.js` (claim + user-decrypt own refund/allocation), `scripts/vest.js` (vesting claim), `scripts/enc_dump.js` (encrypted input fixture).
- RPC resilience: the app and all helper scripts use a viem `fallback` transport over four chain-97 endpoints (publicnode, BNB Chain data-seed 1/2, drpc); override with `NEXT_PUBLIC_RPC_URLS` (app) or `RPC` (scripts, comma-separated). `settle.js` retries each transaction up to 3 times with backoff and rejects non-success receipts.

## Invariants asserted

1. `b1 >= b2 >= b3`; equals the 3 largest of `{R−1,R−1,R−1} ∪ valid bids`; leaders distinct and consistent with `bidderAt`.
2. Below-reserve bids never alter slots and are fully refundable.
3. Escrow conservation: `Σ refunds + 3p = Σ bids`; auction residual 0 after all claims; unfunded bids record only the actual received amount.
4. Settle reverts before reveal, with a bad/tampered proof, on replay; `b3 < R` ⇒ failed, no seller payment.
5. Claim: only after settle, once, no underflow; winner `bid−p` + allocation 1; loser `bid` + 0; failed: full refund + 0.
6. ACL: no public decrypt of `b1,b2,l1..l3` ever; only `b3` after reveal; no cross-bidder decryption.

## HCU: emulator snapshot and on-chain measurement

- TestFhevm emulator snapshot: full bid tx ~1.54M HCU, maxHandle ~828k; claim tx ~1.2M HCU.
- Measured on BSC testnet (chain 97, 2026-12-22) from the HCULimit `getBlockMeter()` at each transaction's block (each was the only FHEVM transaction in its block): sealed bid **2,395,192** HCU, settle **1,758,192**, claim **1,485,192** (v2/v3) / 1,266,160 (v1), claimVested **531,128**. Limits read from chain: maxHCUPerTx = 20,000,000, maxHCUDepthPerTx = 5,000,000. Full table: `docs/GAS-MEASUREMENTS.md`.
