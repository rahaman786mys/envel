# Production readiness

Status as of 2026-12-20. Statuses: **COMPLETE · PARTIAL · PLANNED · REQUIRED · NOT ENABLED**.
This is an honest engineering view, not an audit.

| Milestone | Status | Evidence |
|---|---|---|
| Testnet end-to-end lifecycle | **COMPLETE** | v1/v2/v3 auctions settled on chain 97; claims and vesting claims recorded in `contracts/deployments/97.json` |
| Contract test suite | **COMPLETE** | 33 Foundry tests (`forge test --no-match-contract ForkDebug`), incl. differential fuzz and ACL denial |
| Frontend data tests | **PARTIAL** | 24 Vitest tests for formatting, input validation and evidence integrity; no browser/UI E2E in CI (a 113-check Playwright interaction regression was run manually during the final review) |
| CI | **COMPLETE** | `.github/workflows/ci.yml` (contracts + app), Pages deploy workflow |
| Source verification (Sourcify) | **PARTIAL** | v1 `0x9F6b…` and Judge `0xB9B1…` match; v2/v3/E2E return 404 (not verified) |
| Measured gas | **COMPLETE** | `docs/GAS-MEASUREMENTS.md` from public receipts |
| HCU measured on chain | **PLANNED** | Only the FHEVM emulator snapshot exists (bid ~1.5M, claim ~1.2M); no on-chain HCU figure is published |
| RPC resilience | **PARTIAL** | One public RPC by default; the app surfaces unavailable state but has no multi-RPC failover yet |
| Monitoring / alerting | **PLANNED** | No uptime monitor configured |
| ERC-7984 delivery asset | **PLANNED** | Vesting is an internal encrypted ledger; no delivery token |
| Encrypted eligibility credentials | **PLANNED** | Allowlist tiers are public in this MVP |
| Mobile wallet support | **PLANNED** | Injected wallets only; no WalletConnect/embedded wallet |
| Independent smart-contract audit | **REQUIRED** | Not done |
| Legal / compliance wrapper | **REQUIRED** | Not done (no KYC/AML, no entity) |
| Mainnet deployment | **NOT ENABLED** | Testnet only; no real assets |

## What this means

The protocol is proven on testnet and is engineering-complete for a hackathon, but it is not production-ready. Before mainnet: an audit, HCU measurement and load testing, RPC/keeper hardening, a delivery asset, compliance work, and legal review.
