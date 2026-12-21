# Production readiness

Status as of 2026-12-22. Statuses: **COMPLETE · PARTIAL · PLANNED · REQUIRED · NOT ENABLED**.
This is an honest engineering view, not an audit.

| Milestone | Status | Evidence |
|---|---|---|
| Testnet end-to-end lifecycle | **COMPLETE** | v1/v2/v3 auctions settled on chain 97; claims and vesting claims recorded in `contracts/deployments/97.json` |
| Contract test suite | **COMPLETE** | 34 Foundry tests (`forge test --no-match-contract ForkDebug`), incl. differential fuzz, ACL denial and a 12-bidder full-lifecycle load test |
| Frontend data tests | **PARTIAL** | 49 Vitest tests for formatting, input validation, evidence integrity, illustrative auction math, permissions and lifecycle wording; no browser/UI E2E in CI (a 168-check Playwright interaction regression, 108 responsive checks and 48 contrast checks were run manually during the final review) |
| CI | **COMPLETE** | `.github/workflows/ci.yml` (contracts + app), Pages deploy workflow |
| Source verification (Sourcify) | **COMPLETE** | All four documented deployments match (creation + runtime, chain 97): v1, v2, flagship v3, Judge v3 |
| Measured gas | **COMPLETE** | `docs/GAS-MEASUREMENTS.md` from public receipts |
| HCU measured on chain | **COMPLETE** | Measured 2026-12-22 via `getBlockMeter()` at each tx block (chain 97): sealed bid 2,395,192 (12.0% of the 20,000,000 per-tx cap), settle 1,758,192, claim 1,485,192 (v2/v3), claimVested 531,128. Limits: maxHCUPerTx 20M, maxHCUDepthPerTx 5M. See `docs/GAS-MEASUREMENTS.md` |
| Load / stress testing | **PARTIAL** | 12-bidder full-lifecycle load test in CI (`EnvelAuction.load.t.sol`: 12 bids -> settle -> 12 claims -> vested claim; conservation; bid HCU constant 1,916,128, settle 1,593,224, claim HCU constant 1,430,192 on the emulator); no real-network throughput test yet |
| RPC resilience | **COMPLETE** | Multi-RPC fallback in the app (viem fallback over 4 chain-97 endpoints: publicnode, BNB Chain data-seed x2, drpc) and in every helper script; keeper `settle.js` retries each transaction up to 3 times with backoff and checks receipt status |
| Monitoring / alerting | **PLANNED** | No uptime monitor configured |
| ERC-7984 delivery asset | **PLANNED** | Vesting is an internal encrypted ledger; no delivery token |
| Encrypted eligibility credentials | **PLANNED** | Allowlist tiers are public in this MVP |
| Mobile wallet support | **PLANNED** | Injected wallets only; no WalletConnect/embedded wallet |
| Independent smart-contract audit | **REQUIRED** | Not done |
| Legal / compliance wrapper | **REQUIRED** | Not done (no KYC/AML, no entity) |
| Mainnet deployment | **NOT ENABLED** | Testnet only; no real assets |

## What this means

The protocol works on testnet, but it is not production-ready. Before mainnet: an audit, real-network load testing, monitoring, a delivery asset, compliance work, and legal review.

## Known limitations (must be read before any production use)

- **Independent security audit is required.** The KMS settlement proof and Sourcify source match are not audits.
- **No mainnet deployment.** Chain 97 only; mainnet is not enabled.
- **Mock assets.** cUSDC and USDCMock on testnet carry no real value.
- **Zero-quantity is a contract-level limitation.** The app rejects a zero requested quantity, but frontend validation is not a contract-level fix.
- **FHE infrastructure is trusted.** The FHEVM coprocessor is trusted for computation correctness.
- **The KMS is trusted.** Threshold decryption and proof issuance rely on it; the on-chain proof binds handles and cleartexts.
- **Public metadata allows inference.** Addresses, timing, bid count, wrap activity and the clearing price are public; small auctions (the flagship has 3 bids) carry meaningful inference risk.
- **The issuer deployment interface is a prototype.** Launch Studio is read-only in this public beta.
- **Internal vesting is not token delivery.** The encrypted vesting ledger is not an ERC-7984 delivery asset.
