# ENVEL confidentiality notes

## One number out

At close, `requestReveal()` calls `FHE.makePubliclyDecryptable` on **exactly one handle: `b3`**, the third-highest bid (clearing price). `b1`, `b2`, leader indices, winner identities, refunds, allocations and requested quantities are never publicly decryptable. `settle()` verifies the KMS proof over that stored handle with `FHE.checkSignatures` and checks the reserve from the same number.

## Who can decrypt what

| Data | Public / explorer | Bidder | Auction + FHEVM | KMS | Auditor (optional) | Seller |
|---|---|---|---|---|---|---|
| Params (R, closeTime, walletCap, allowlist/tiers, auditor) | Yes | Yes | Yes | — | Yes | Yes |
| Bid existence, address, index, timing, count | Yes | Yes | Yes | — | Yes | Yes |
| Bid amount | Handle only | Own bid | Compute only (`allowThis`) | Only `b3` at settle | All bids if enabled | **Never** |
| Requested quantity | Handle only | Own | Compute only | No | If enabled | Never |
| Running top-3 + leader indices | Handle only | No | `allowThis` only | No | No | Never |
| Clearing price `b3` | After settle (KMS-signed) | Yes | Yes | Yes | Yes | Yes |
| Winner identity | Not published as a list | Own outcome only | Computes in FHE | No | Inferable if enabled | Allocation only after claim |
| Refund | Encrypted transfer | Own after claim | Computes | No | If enabled | Never |
| Allocation | Encrypted | Own after claim | Computes | No | If enabled | Allocation only (delivery) |
| Wrap / unwrap amount | Public | Public | — | — | Public | Public |

## Honest leaks

- Wallet address, that a bid happened, timing, and bid count are public (demand pace leaks).
- Wrapping the exact bid amount right before bidding correlates funding with the bid. Mitigation: shade ahead / hold cUSDC / uniform chunks. Unwrapping a refund after claim reveals its amount.
- Claim transactions and events are public, though identical for winners and losers; claim timing can correlate weakly with outcome. Every claimer receives an encrypted cUSDC transfer.
- Gas and handle metadata are public but the circuit is constant (no branch, revert or gas oracle on the encrypted value).
- KMS committee threshold honesty is assumed; the proof binds handles and cleartexts.
- If an `auditor` is configured, that party can decrypt every bid and quantity by design (disclosed at deploy). The seller is never granted bid amounts and cannot be the auditor.
- Allowlists and tiers are public in this MVP; a tier is not a credential and an address is not a person. Encrypted eligibility credentials are roadmap.
- **Not anonymity, not a mixer, not untraceable.** ENVEL is confidential pricing, not private identity.

## What we never claim

"Zero leaked bids", "nobody sees your bid", "no reveal step", "anonymous", "untraceable", "private refunds", "even the issuer can't read it", "truth-telling is dominant", "Vickrey", "mainnet ready", "compliant".
