# Trust assumptions

What ENVEL asks you to trust, and what it does not.

## Trusted components
1. **FHEVM coprocessor (Zama).** Correctness of FHE operations (comparisons, selects, min, mul, div) is trusted. A bug there could produce a wrong ranking or allocation.
2. **Threshold KMS (Zama).** Public decryption of `b3` assumes a threshold of KMS operators is honest. `settle()` verifies their signed proof on chain, so a wrong or tampered cleartext is rejected, but collusion to sign a false value is assumed away by the threshold assumption.
4. **Public RPC.** The app and helper scripts use a primary public RPC with fallback endpoints (viem `fallback` over four chain-97 providers); a malicious RPC could hide or delay data, though anyone can re-read from another node or BscScan.
5. **Wallet.** The bidder's wallet and browser environment are trusted for key handling.
6. **Mock assets.** cUSDCMock/USDCMock are testnet mocks with public mint; there is no economic value.

## Not trusted / not required
- **No administrator.** The contract has no owner, admin, pause, cancel, withdraw or upgrade. Nobody can move escrow or change the rules after deployment.
- **No server.** The frontend is static; there is no backend that could censor or alter results.
- **No centralized relayer decision.** Anyone can call `requestReveal()` and `settle()` with the KMS proof.

## Public metadata (by design)
Wallet addresses, timing, bid count, wrap activity, contract parameters and the clearing price after settlement are public. ENVEL does not hide participation, only the contents of bids, quantities, allocations, refunds and vesting balances.

## Price rule
Stop-out uniform price (all winners pay the lowest winning bid), **not Vickrey**. Unit-demand bidders may shade toward the expected cutoff; we do not claim truth-telling is dominant.

## Allowlist
Tiers and allowlists are public in this MVP. An allowlist entry is an address, not a verified person, and the seller curates it. Encrypted credentials are roadmap.

## Immutability consequences
Because nothing is upgradeable, a bug cannot be patched. Funds in escrow are only recoverable through the designed claim/refund paths, and after `closeTime + emergencyDelay` bidders can pull refunds if settlement never happened. This is a deliberate trade-off: no rug surface, but no recovery from a contract bug either.

## What has been verified vs assumed
- Verified on chain: settlement, one-number reveal, claims, vesting claims (`deployments/97.json`).
- Verified on a chain fork: the real cUSDCMock receiver semantics.
- Not verified: HCU on chain, KMS implementation internals, long-run scalability.
