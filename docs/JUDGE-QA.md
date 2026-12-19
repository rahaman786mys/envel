# Judge Q&A

Short, honest answers. Details: `docs/CONFIDENTIALITY.md`, `docs/CONTRACT-BEHAVIOR.md`, `docs/PRODUCTION-READINESS.md`.

1. **Why FHE and not commit–reveal?** Commit–reveal eventually exposes every bid before settlement and allows non-reveal griefing. FHE ranks and allocates while values stay encrypted, and losers never reveal.
2. **Why FHE and not a TEE?** No hardware enclave trust, and the computation stays verifiable on a public chain. We still trust the FHEVM coprocessor and KMS for correctness.
3. **Why BNB Chain?** Zama FHEVM is deployed on BSC testnet, cUSDCMock exists there, and BNB Chain's 2026 privacy whitepaper names FHE in its privacy stack.
4. **What exactly is public?** Addresses, timing, bid count, wrap activity, parameters, clearing price after settlement, vesting schedule.
5. **What is encrypted?** Bid prices, requested quantities, running top-3 and leader indices, winner identity, allocations, refunds, vesting balances.
6. **Can the seller see bids?** No. The seller gets ACL only on the allocation, for delivery.
7. **Who can see all bids?** Only an independent auditor if one was configured at deploy (never the seller, never a bidder). Otherwise nobody.
8. **Is this anonymous?** No. It is confidential: participants are visible, their amounts are not.
9. **Is it Vickrey?** No. Stop-out uniform price; bidders can shade. Vickrey `b4` would reveal a losing bid.
10. **How do you prove the revealed price is real?** The KMS signs the decrypted value for the stored handle and `settle()` verifies it with `FHE.checkSignatures`.
11. **What if the KMS is down?** Settlement waits; after `closeTime + emergencyDelay` bidders can pull full refunds.
12. **What if fewer than 3 valid bids?** `b3` stays at the reserve floor, settlement marks the auction failed, everyone is refunded in full (see CONTRACT-BEHAVIOR.md).
13. **Can a winner stay hidden?** The contract publishes no winner list or mapping; wallet activity and claim timing remain public.
14. **Is the allocation really private?** Yes: stored encrypted with bidder ACL; seller has delivery-only ACL.
15. **What about vesting?** Linear in FHE after a cliff; claimed and claimable stay encrypted; repeatable claims stop at fullyClaimed.
16. **Is it audited?** No. Not claimed.
17. **Is it mainnet-ready?** No. See PRODUCTION-READINESS.md: audit, HCU measurement, RPC hardening, delivery asset and legal work are required.
16. **What about HCU / scalability?** Emulator snapshot ~1.5M bid / ~1.2M claim; on-chain HCU has not been measured. Fixed 3 slots; larger K costs more per bid.
18. **Why immutable, no admin?** No rug surface. Trade-off: bugs cannot be patched.
19. **Can you cancel an auction?** No. Bidders can always refund after the emergency delay if unsettled.
20. **What stops a seller from shilling?** Nothing trustlessly: the seller cannot bid, but a second wallet could unless the allowlist is independently curated.
21. **What if the token transfer under-delivers?** The bid is the actual received cUSDC handle, not the requested amount, so phantom escrow cannot win.
22. **Business model?** Hypothesis only: a module licence or small settlement fee for launchpads/issuers. No customers or revenue are claimed.
23. **Roadmap?** ERC-7984 delivery asset, encrypted credentials, N-block sales, pro-rata mode, auditor reporting, mobile wallets, audit.
24. **Regulatory posture?** Testnet prototype, mock assets, not an offering; no VASP/CASP registration. Real deployment needs legal/compliance work.
25. **Was AI used?** Yes: built by a solo developer with an AI coding agent. The agent's changes are in the repo and the human reviewed and ran them.
