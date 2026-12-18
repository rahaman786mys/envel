# ENVEL mechanism

## What it is

A fixed **3-block sealed-bid allocation auction** with a **stop-out uniform price** and **winner-blind claims**, for a seller placing strategic allocation blocks to an allowlisted set of bidders.

- Each bidder submits one encrypted bid for one block.
- On-chain FHE maintains the encrypted top-3 values and the encrypted indices of their owners.
- After close, only the **third-highest bid** (`b3`) is publicly decrypted: it is the clearing price every winner pays.
- Winners are never named. Each bidder proves their own win inside FHE at claim time.

## Rules

| Rule | Value |
|---|---|
| Blocks | 3 (constant) |
| Reserve `R` | `>= 1`; public. Initialized slots `R−1` ⇒ bids `< R` can never enter top-3 |
| Price | `p = b3` (lowest winning bid) if `b3 >= R`; otherwise the auction fails |
| Ties | strict `FHE.gt` ⇒ earliest bid keeps the slot (FIFO) |
| One bid | per address (`hasBid`), not per person |
| Seller | cannot bid |
| Failed auction | `b3 < R` (incl. fewer than 3 valid bids) ⇒ every bidder fully refunded |
| Emergency | `closeTime + emergencyDelay` with no settlement ⇒ bidders pull full refunds |
| Bids < reserve | accepted and escrowed, never in top-3, fully refunded at claim |

## Worked example (5 bidders)

Reserve 5.00 cUSDC; bids 12.40, 9.80, 7.10, 6.40, 5.20.

- Encrypted top-3: 12.40 / 9.80 / 7.10 → public clearing price **7.10**
- Seller receives 3 × 7.10 = **21.30**
- Winner refunds: 5.30 / 2.70 / 0.00 · Loser refunds: 6.40 / 5.20 (encrypted)
- Total refunds 19.60; 21.30 + 19.60 = 40.90 = Σ bids ✓
- Public after settle: clearing price 7.10, bid count 5, 2 losing bids stay sealed forever, no winner names.

## Economics and honesty

- Stop-out uniform price is **not Vickrey**. With unit demand, bidders may shade toward the expected cutoff; we do not claim truth-telling is dominant.
- Marginal winner's bid equals the public clearing price by arithmetic (with exactly 3 bidders, all three win by elimination). What stays hidden is the identity of winners and the losing bids.
- Why keep `b3` for the sprint: **only one number is ever revealed**; reserve check uses the same number; simplest circuit. Vickrey pricing `(p = max(b4, R))` would restore incentive compatibility but requires publicly revealing a losing bid (`b4`), breaking "losing bids stay sealed". Documented as v2.
- Roadmap: N blocks (parameter), block weights/vesting metadata, partial fill, pro-rata clearing house.
