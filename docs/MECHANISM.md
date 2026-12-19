# ENVEL mechanism

## What it is

A fixed **3-block sealed-bid allocation auction** with a **stop-out uniform price** and **winner-blind claims**, for a seller placing strategic allocation blocks to an allowlisted set of bidders.

- Each bidder seals an encrypted bid **and** an encrypted requested quantity (two encrypted inputs, two wallet confirmations).
- Wallet cap is applied inside FHE at claim: `allocation = won ? min(quantity, cap) : 0`.
- On-chain FHE maintains the encrypted top-3 values and the encrypted indices of their owners.
- After close, only the **third-highest bid** (`b3`) is publicly decrypted: it is the clearing price every winner pays.
- The contract does not publish a winner list; wallet activity remains public. Each bidder proves their own win inside FHE at claim time.

## Rules

| Rule | Value |
|---|---|
| Blocks | 3 (constant) |
| Reserve `R` | `>= 1`; public. Initialized slots `R−1` ⇒ bids `< R` can never enter top-3 |
| Price | `p = b3` (lowest winning bid) if `b3 >= R`; otherwise the auction fails |
| Wallet cap | public parameter; allocation `min(quantity, cap)` computed in FHE |
| Eligibility (MVP) | public allowlist + optional public tier `tierOf[addr] >= requiredTier`; encrypted credentials are roadmap |
| Ties | strict `FHE.gt` ⇒ earliest bid keeps the slot (FIFO) |
| One bid | per address (`hasBid`), not per person |
| Seller | cannot bid |
| Failed auction | `b3 < R` (incl. fewer than 3 valid bids) ⇒ bidders are entitled to full refunds via claim |
| Emergency | `closeTime + emergencyDelay` with no settlement ⇒ bidders pull full refunds |
| Bids < reserve | accepted and escrowed, never in top-3, refunded at claim |

## Bid flow (two encrypted inputs)

1. `commitQuantity(externalEuint64 q, proof)` from the bidder: proof bound to `(bidder, EnvelAuction)`; stores `q` encrypted for the bidder (+ auditor if configured).
2. `cUSDC.confidentialTransferAndCall(auction, externalEuint64 amount, proof, "")`: proof bound to `(bidder, cUSDCMock)`; the token moves the actual amount and calls the auction callback, which inserts the **actual received handle** into the encrypted top-3.
   Why two transactions: a Zama input proof binds `(msg.sender, verifying contract)`, and inside the token callback `msg.sender` is the token, so a quantity proof cannot be verified there.

## Settlement

1. `requestReveal()` (permissionless after close): only `b3` becomes publicly decryptable; handle stored.
2. Off-chain: `decryptPublicValues([b3Handle])` → clear value, raw ABI-encoded cleartexts, KMS proof.
3. `settle(clear, proof)` (anyone): `FHE.checkSignatures(storedHandle, clear, proof)`; `p = b3`; `p < R` ⇒ failed; else seller paid `3 × p` as three encrypted transfers of `p`.

## Claim (winner-blind)

Same call for everyone: `won = eq(idx, l1) | eq(idx, l2) | eq(idx, l3)`, `pay = select(won, p, 0)`, `refund = bid − pay`, `alloc = select(won, min(q, cap), 0)`.
The contract sends an encrypted cUSDC refund to the claimer and stores bidder-readable `refundOf` / `allocationOf`; the seller gets ACL on `allocationOf` only (delivery), never on bid amounts. An optional independent auditor (never the seller, never a bidder) gets bid/refund/allocation ACL for reconciliation.

## Confidential vesting

After a successful settlement and the winner-blind auction claim, each bidder's encrypted allocation becomes a private vesting position:

- **Public:** `vestingStart`, `cliffDuration`, `vestingDuration`.
- **Encrypted per bidder:** `allocation`, `claimed`, `claimable` (each readable only by the bidder; the seller never gets the vesting balance, the claimed amount, or the allocation total).
- `claimVested()` (repeatable until `fullyClaimed`):
  - before `start + cliff`: vested = 0
  - after `start + duration`: vested = allocation
  - in between: `vested = allocation × elapsed / duration` (FHE multiplication with an encrypted multiplier, division by the public duration)
  - `claimable = max(vested − claimed, 0)`; `claimed += claimable`
- Failed auctions never create vesting positions; double claims and claims after full vesting revert.
- The arithmetic is bounded: `allocation × vestingDuration` must fit in `uint64` (documented; demo units are small).
- This is an internal encrypted vesting ledger; an ERC-7984 delivery asset, token transfers and the seller-side delivery tooling are the next step.

## Worked example (v1 demo, 5 bidders)

Reserve 5.00 cUSDC; bids 12.40, 9.80, 7.10, 6.40, 5.20.

- Encrypted top-3: 12.40 / 9.80 / 7.10 → public clearing price **7.10**
- Seller receives 3 × 7.10 = **21.30**
- Winner refunds: 5.30 / 2.70 / 0.00 · Loser refunds: 6.40 / 5.20 (encrypted)
- Total refunds 19.60; 21.30 + 19.60 = 40.90 = Σ bids ✓
- Public after settle: clearing price 7.10, bid count 5, 2 losing bids sealed forever, no winner list (wallet activity is public).

## Economics and honesty

- Stop-out uniform price is **not Vickrey**. With unit demand, bidders may shade toward the expected cutoff; we do not claim truth-telling is dominant.
- The marginal winner's bid equals the public clearing price by arithmetic (with exactly 3 bidders, all three win by elimination). What stays hidden is the identity of winners and the losing bids.
- Vickrey pricing `(p = max(b4, R))` would restore incentive compatibility but requires publicly revealing a losing bid (`b4`), breaking "losing bids stay sealed". Documented as v2.
- Vesting, encrypted eligibility credentials and a claimable ERC-7984 allocation asset are roadmap; the MVP stores encrypted allocation and grants the seller allocation-only ACL for delivery.
