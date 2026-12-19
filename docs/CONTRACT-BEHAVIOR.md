# ENVEL contract behavior (described from source and tests, read-only)

Source: `contracts/src/EnvelAuction.sol` (429 lines). This is a description, not a security audit.

## Parameters (immutable)
`cUSDC`, `seller`, `auditor` (optional), `reservePrice R >= 1`, `closeTime`, `emergencyDelay > 0`, `walletCap > 0`, `requiredTier`, `vestingStart`, `cliffDuration <= vestingDuration`, `vestingDuration > 0`, allowlist + public tiers. No owner, admin, pause, cancel, withdraw or upgrade.

## Fewer than 3 valid bids
The three top slots start at `R-1`. A bid only enters if strictly greater than the current slot, so fewer than three bids above `R-1` leave `b3 = R-1` (or a lower slot value never replaces it).
At close, `requestReveal()` still makes `b3` public and `settle()` still runs:
- `p = b3 < R` → `failed = true`, `clearingPrice = 0`, **the seller receives nothing**, all bidders claim full refunds (`refund = bid`, `allocation = 0`).
- The publicly decrypted value is `R-1`, not a real bid; the UI must present it as "no valid clearing price".
Success effectively requires at least three bids with value ≥ R (the third-highest must be ≥ R).

## Reserve rules
- Bids ≤ `R-1` are accepted and escrowed but can never enter the top three (strict `gt` against slots initialized at `R-1`).
- They are entitled to a full refund, pulled at claim, and they count toward the public bid count.
- Ties: strict `gt` means the earlier bid keeps the slot (FIFO).

## Cap rules
- `walletCap` is public; the requested quantity is encrypted.
- At claim, allocation = `won ? min(quantity, cap) : 0` computed in FHE.
- **Edge case to note:** a winner who requested quantity 0 still pays the clearing price and receives allocation 0 (refund = bid − price). Nothing prevents committing a zero quantity.

## Vesting math
- `elapsed = now − vestingStart` (0 if before start).
- before `cliffDuration`: vested = 0.
- at/after `vestingDuration`: vested = allocation.
- otherwise: `vested = allocation × elapsed / vestingDuration` (FHE multiplication with an encrypted multiplier, division by the public duration).
- `claimable = max(vested − claimed, 0)`; `claimed += claimable`; `fullyClaimed` is set publicly once `elapsed >= vestingDuration`.
- Claimable/claimed handles are allowed to the bidder only (`allowThis` + `allow(bidder)`). The seller never gets vesting balances.
- Overflow bound: `allocation × vestingDuration` must fit in `uint64` (documented in the contract).

## requestReveal
- Anyone, after `closeTime`, once, while not settled/cancelled.
- Calls `FHE.makePubliclyDecryptable(b3)` and stores `b3Handle`. No other handle is made public.

## settle
- Anyone, after `requestReveal`, once.
- Verifies the KMS proof against the stored handle with `FHE.checkSignatures` (reverts if invalid), decodes `p`.
- Success: pays the seller `3 × p` as three encrypted transfers; sets `clearingPrice`.
- Failure: `failed = true`; no seller payment.
- Replay reverts (`settled` flag); a tampered clear value reverts.

## Claim / vesting / refunds
- `claim()`: only for bidders, after settlement, once; stores encrypted refund and allocation; sends an encrypted cUSDC transfer to the claimer; grants the seller ACL on the allocation only (delivery) and the auditor on refund/allocation if configured.
- `claimVested()`: only after settlement and after `claim()`; repeatable until `fullyClaimed`.
- `emergencyRefund()`: only after `closeTime + emergencyDelay` if not settled; the first call cancels settlement permanently; each bidder pulls their full bid.

## Surprising points flagged
1. A zero-quantity winner pays the clearing price and receives nothing (cap/min math).
2. In a failed auction the public "clearing price" decrypts to `R-1`, which is not a bid.
3. With exactly three bidders, all three win by elimination (documented, not a bug).
4. `settle()` pays the seller immediately, before winners claim.
5. The emergency path can permanently disable settlement after the delay.
