# Gas and HCU measurements (on-chain, BSC testnet 97)

## Gas (from public transaction receipts)

**Measured:** 2026-12-20 on BNB Smart Chain Testnet (chain 97) via public RPC receipts of already-mined transactions.
**Source:** `cast receipt <hash> --json` -> `gasUsed`. Every hash below is recorded in `contracts/deployments/97.json` (or its Judge note).

| Operation | Contract | gasUsed | Tx |
|---|---|---:|---|
| Sealed bid (price) | v1 | **1,581,168** | `0xb6679644?` |
| Sealed bid (price) | Judge v3 | **1,579,166** | `0x11aa1d6e?` |
| Commit encrypted quantity | Judge v3 | **333,708** | `0x7cbdf3dd?` |
| requestReveal | v1 | **151,907** | `0xa4738733?` |
| requestReveal | v2 | **151,773** | `0x2a88512d?` |
| requestReveal | v3 | **151,839** | `0x395b0c0e?` |
| settle (KMS proof verified) | v1 | **1,351,456** | `0xa8f6a708?` |
| settle | v2 | **1,351,252** | `0xb21e11e7?` |
| settle | v3 | **1,351,296** | `0xaa30dacc?` |
| claim (winner-blind) | v1 | **806,184** | `0x7ebea45d?` |
| claim | v3 | **836,004** | `0xb9b3d8a7?` |
| claimVested | v3 | **362,329** | `0xc651a52d?` |

- Gas is cheap on this testnet at ~0.1 gwei: a bid costs roughly **0.00016 tBNB**.
- Values are exact receipt fields, not estimates. Contract deploy, wrap and mint transactions are not included because their hashes are not in the deployment record.

## HCU (measured on chain, 2026-12-22)

**Method:** `getBlockMeter()` was read on the chain-97 HCULimit contract at each transaction's block
(`eth_call` pinned to block N, public RPC). Each transaction below was the only FHEVM transaction in its
block, so the block meter equals that transaction's HCU consumption.

Chain-97 FHEVM host contracts and limits (read on chain):

| Item | Value |
|---|---|
| FHEVMExecutor (coprocessor) | `0x24f6bBCd97E2FE90E43cb9C32B89A9828d8Ece08` (v0.6.0) |
| HCULimit | `0x7bDfa66E82659de3e47C6bc69E97B82f7142441E` (v0.5.0) |
| maxHCUPerTx | **20,000,000** |
| maxHCUDepthPerTx | 5,000,000 |
| Global HCU cap per block | 281,474,976,710,655 (uint48 max; not binding) |
| Allowlist active | false |

| Operation | Contract | FHEVM events | HCU on chain | % of 20M per-tx cap | Tx |
|---|---|---:|---:|---:|---|
| Sealed bid | v1 | 32 | **2,395,192** | 12.0% | `0xb6679644?` |
| Sealed bid | Judge v3 | 32 | **2,395,192** | 12.0% | `0x11aa1d6e?` |
| Sealed bid | v1 | 31 | 2,395,160 | 12.0% | `0x27fbb79c?` |
| settle (KMS proof verified) | v1 / v2 / v3 | 21 | **1,758,192** | 8.8% | `0xaa30dacc?` |
| claim (winner-blind) | v1 | 18 | 1,266,160 | 6.3% | `0x7ebea45d?` |
| claim (winner-blind) | v2 / v3 | 20 | **1,485,192** | 7.4% | `0xb9b3d8a7?` |
| claimVested | v3 | 8 | **531,128** | 2.7% | `0xc651a52d?` |
| commitQuantity | Judge v3 | 1 (input proof) | 0 | 0% | `0x7cbdf3dd?` |
| requestReveal | v1 / v2 / v3 | 0 | 0 | 0% | `0x395b0c0e?` |

- The largest single transaction, a sealed bid, uses **12.0%** of the 20,000,000 per-transaction HCU cap.
- The earlier FHEVM emulator snapshot (bid ~1.54M with maxHandle ~828k, claim ~1.2M) is superseded by
  these on-chain figures. The emulator's max handle depth (~828k) is below the 5,000,000 depth cap.
- Per-handle depth is not exposed by the deployed HCULimit contract; no recorded transaction hit a
  per-transaction, depth or block HCU limit.
- Multi-bidder load testing and keeper/multi-RPC hardening remain to be done (see `docs/PRODUCTION-READINESS.md`).
