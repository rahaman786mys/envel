# Gas measurements (read-only, from public transaction receipts)

**Measured:** 2026-12-20 on BNB Smart Chain Testnet (chain 97) via public RPC receipts of already-mined transactions.
**Source:** `cast receipt <hash> --json` → `gasUsed`. Every hash below is recorded in `contracts/deployments/97.json` (or its Judge note).

| Operation | Contract | gasUsed | Tx |
|---|---|---:|---|
| Sealed bid (price) | v1 | **1,581,168** | `0xb6679644…` |
| Sealed bid (price) | Judge v3 | **1,579,166** | `0x11aa1d6e…` |
| Commit encrypted quantity | Judge v3 | **333,708** | `0x7cbdf3dd…` |
| requestReveal | v1 | **151,907** | `0xa4738733…` |
| requestReveal | v2 | **151,773** | `0x2a88512d…` |
| requestReveal | v3 | **151,839** | `0x395b0c0e…` |
| settle (KMS proof verified) | v1 | **1,351,456** | `0xa8f6a708…` |
| settle | v2 | **1,351,252** | `0xb21e11e7…` |
| settle | v3 | **1,351,296** | `0xaa30dacc…` |
| claim (winner-blind) | v1 | **806,184** | `0x7ebea45d…` |
| claim | v3 | **836,004** | `0xb9b3d8a7…` |
| claimVested | v3 | **362,329** | `0xc651a52d…` |

## Notes

- Gas is cheap on this testnet at ~0.1 gwei: a bid costs roughly **0.00016 tBNB**.
- **HCU is not measurable from receipts.** The HCU cost is metered by FHEVM and must be measured separately (snapshot from the FHEVM emulator: bid ≈1.5M, claim ≈1.2M); on-chain HCU remains **to be measured**.
- Values are exact receipt fields, not estimates. Contract deploy, wrap and mint transactions are not included because their hashes are not in the deployment record.
