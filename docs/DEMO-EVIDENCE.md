# ENVEL demo evidence

**Evidence review date:** 2026-12-20 · **Network:** BNB Smart Chain Testnet, chain ID 97
**Source of truth:** `contracts/deployments/97.json` (mirrored in `app/src/config/97.json`)
**Viewer:** `app/src/lib/evidence.ts` (typed model; UI reads from it)

## 1. Purpose of each historical auction

| ID | Purpose |
|---|---|
| v1 `0x9F6b…1ca39` | Prove confidential price discovery: sealed bids, encrypted top-3, one public handle, KMS settlement, winner-blind claims. |
| v2 `0x987C…1f889` | Prove an encrypted requested quantity and a wallet cap applied inside FHE. |
| v3 `0xeE55…B89E` | Prove confidential linear vesting with repeatable private claims on top of v2. |
| E2E `0xdE2b…156f` | A clean full-lifecycle regression run (bids → settle → claims → vesting) on v3. |
| Judge `0xB9B1…7f3f` | The current live auction for outside participants; closes after the hackathon deadline. |

## 2. Full public contract addresses

- v1: `0x9F6be7eEcB55Fe740744A72c190E3721BCF1ca39`
- v2: `0x987C2c4F70593ce0EDF4226Ac4Ef45b52b41f889`
- v3: `0xeE557Ac5eBb60D4e7c26097d202776D7080FB89E`
- E2E: `0xdE2b2E22d038E43d8AC86F7Ac54AE7c560cC156f`
- Judge: `0xB9B116e13C44383cd5b05caD7Be52e1EBE4E7f3f`
- cUSDCMock: `0xbD875FBC6048461f703691793049Da082CeF9e78` · USDCMock: `0xf468c93b4f9c5fc72698d0674b7c5c61ced124dc`

## 3. Chain ID and network

Chain ID **97** (0x61), BNB Smart Chain Testnet. Explorer: https://testnet.bscscan.com

## 4. Contract version

One source contract (`EnvelAuction.sol`) deployed in three capability generations: **v1** (price), **v2** (quantity + cap), **v3** (vesting). The Judge and E2E auctions are v3.

## 5. Documented feature support

| Feature | v1 | v2 | v3 / E2E / Judge |
|---|---|---|---|
| Sealed bid (ERC-7984) | ✓ | ✓ | ✓ |
| Encrypted top-3 + leader indices | ✓ | ✓ | ✓ |
| Only b3 public | ✓ | ✓ | ✓ |
| KMS-proof settlement | ✓ | ✓ | ✓ |
| Winner-blind claim | ✓ | ✓ | ✓ |
| Encrypted refund | ✓ | ✓ | ✓ |
| Encrypted requested quantity | - | ✓ | ✓ |
| Wallet cap inside FHE | - | ✓ | ✓ |
| Allowlist tiers | - | ✓ | ✓ |
| Confidential vesting | - | - | ✓ |

## 6. Public settlement evidence

Read-only chain queries on 2026-12-20 (no transaction submitted):

| Auction | Phase | Bids | Clearing | Reserve | Cap | Settled | Close |
|---|---|---:|---:|---:|---:|---|---|
| v1 | 3 Settled | 5 | 7.10 cUSDC | 5.00 | n/a (v1 has no cap) | true | 1797605593 |
| v2 | 3 Settled | 3 | 6.00 cUSDC | 1.00 | 25 | true | 1797675770 |
| v3 | 3 Settled | 3 | 6.00 cUSDC | 1.00 | 25 | true | 1797684091 |
| E2E | 3 Settled | 3 | 3.00 cUSDC | 1.00 | 25 | true | 1797703364 |
| Judge | 0 Open | 2 | - | 1.00 | 100 | false | 1800273600 |

Transaction links (subset; the full list is in the deployment record): v1 requestReveal `0xa4738733…`, settle `0xa8f6a708…`; v2 requestReveal `0x2a88512d…`, settle `0xb21e11e7…`; v3 requestReveal `0x395b0c0e…`, settle `0xaa30dacc…`; E2E requestReveal `0x6935256e…`, settle `0xeb8a83d6…`.

## 7. Public clearing price

v1 **7.10**, v2 **6.00**, v3 **6.00**, E2E **3.00** cUSDC. The Judge Auction has no clearing price until settlement.

## 8. Source verification

Sourcify (creation + runtime match, chain 97): **v1 and Judge**. v2, v3 and E2E are **not yet verified**. Source verification is not the same as KMS settlement proof verification.

## 9. Separate demonstrations - no combined record

**Important correction:** an earlier summary said "5 bids → 7.10 clearing → claims → vesting". That combined two deployments:
- **5 bids, 7.10 clearing, claims** = v1 `0x9F6b…` (which has **no vesting code**).
- **Vesting claims** (w1 25, w2 15) = v3 `0xeE55…B89E`, whose clearing price was **6.00**, not 7.10.

They are documented here as separate records. No single auction has both the 7.10 clearing price and vesting.

## 10. Primary demonstration recommendation

**Flagship: v3 `0xeE557Ac5eBb60D4e7c26097d202776D7080FB89E`** for the future 90-second judge experience: it is the only completed auction that demonstrates the full current feature set (quantity, cap, vesting, winner-blind claims) with a genuine settled lifecycle and documented transactions.

Comparison considered:
| Candidate | Evidence in repo record | Vesting through fullyClaimed | Documented txs | Explainability |
|---|---|---|---|---|
| v3 `0xeE55…` | yes | yes | bids, claims, 2 vested claims | high (latest features) |
| E2E `0xdE2b…` | **no** (not in `deployments/97.json`) | yes | none recorded | low without a record |

The E2E auction is therefore **not** used in public surfaces until its transactions are added to the deployment record from verifiable sources.

**Secondary (accounting): v1 `0x9F6b…`** - the verified-source auction with the most complete public accounting reconciliation (21.30 + 19.60 = 40.90).
**No new deployment is required** for the evidence model; existing completed auctions cover the demonstration. The only gap is v2/v3 source verification on Sourcify.

## 11. Public evidence vs authorized private information

Public: addresses, timing, bid count, wrap activity, clearing price, contract parameters, transaction hashes.
Private (never in this document): individual bid amounts, quantities, allocations, refunds, vesting balances, or any investor-to-outcome mapping. Those are decryptable only by the bidder (and allocation by the seller for delivery).

## 12. Historical vs live auction

**Live auction:** Judge `0xB9B1…` - state read from chain; it closes Jan 18 2027 12:00 UTC and settles Jan 19 2027, after the submission deadline.
**Completed auctions:** v1, v2, v3, E2E - fixed historical records; they stay understandable even if the RPC is down.
**Historical replay:** an explanatory presentation of completed activity; it is not a new transaction and no replay UI exists yet.

## 13. Remaining gaps

- v2, v3 and E2E have no Sourcify source verification yet.
- The Judge Auction cannot demonstrate a full lifecycle before the deadline.
- No replay experience exists yet; only the data model supports it.
- Claim/vesting outcomes are documented as disclosed fixture values (from the team's own test wallets), separate from public settlement evidence.

## 14. Evidence review date

2026-12-20 (chain queries executed in this review).
