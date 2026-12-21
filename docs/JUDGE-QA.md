# Judge Q&A

Short, honest answers. Details: `docs/CONFIDENTIALITY.md`, `docs/CONTRACT-BEHAVIOR.md`, `docs/PRODUCTION-READINESS.md`.

1. **Why FHE and not commit–reveal?** Commit–reveal eventually exposes every bid before settlement and allows non-reveal griefing. FHE ranks and allocates while values stay encrypted, and losing bids never need to be revealed.
2. **Why FHE and not a TEE?** The computation runs on encrypted inputs with a public on-chain settlement path rather than relying on a hardware enclave. We still trust the FHEVM coprocessor and the KMS for correctness.
3. **Why BNB Chain?** Zama FHEVM is deployed on BSC testnet, cUSDCMock exists there, and BNB Chain's 2026 privacy whitepaper names FHE in its privacy stack.
4. **What exactly is public?** Addresses, timing, bid count, wrap activity, auction parameters, the clearing price after settlement, and the vesting schedule.
5. **What is encrypted?** Bid prices, requested quantities, running top-3 and leader indices, allocations, refunds, vesting balances, claimed balances.
6. **What does the issuer see?** Public parameters, public wallet activity, and delivery-only access to winning allocations after claim. No path to bid prices, losing bids, refunds or vesting balances.
7. **What does the investor see?** Only their own values with their wallet: own bid, requested quantity, allocation, refund, vesting and claimed balances. Never another bidder's inputs.
8. **What can the public infer?** Wallet activity, timing, bid count and the clearing price can suggest relationships or outcomes, especially in small auctions (the flagship has 3 bids). Confidential, not anonymous.
9. **Who else can decrypt?** Only an independent auditor if the deployment grants that scope; it is never a blanket view. Otherwise no other role has a decryption path.
10. **Is this anonymous?** No. It is confidential: participants are visible, their amounts are not.
11. **Is it Vickrey?** No. Stop-out uniform price; bidders can shade toward the expected cutoff. A Vickrey `b4` would reveal a losing bid.
12. **How is the clearing price determined?** Three winning positions. After ranking, `b3` (the third-highest qualifying bid) is the uniform price every winner pays; the seller receives 3 × b3.
13. **What if fewer than 3 qualifying bids?** `b3` stays at the reserve floor and settlement marks the auction failed. Total bid count is not qualifying count; bidders are then entitled to full refunds, pulled by claim.
14. **How are caps applied?** `min(requested quantity, wallet cap)` runs inside FHE at claim. The cap is a public rule; the resulting allocation stays encrypted.
15. **What does the KMS proof establish?** That the decrypted value matches the stored clearing-price handle. `settle()` checks it on chain with `FHE.checkSignatures`.
16. **What does source verification establish?** That the deployed bytecode matches the published source (Sourcify). It does not establish correctness, and it is checked per deployment address.
17. **Is the protocol audited?** No. Not claimed. An independent audit is required before production.
18. **Is vesting actual token delivery?** No. Vesting is an internal encrypted ledger; an ERC-7984 delivery asset is roadmap.
19. **What is the zero-quantity limitation?** The app rejects a zero requested quantity, but the contract itself accepts it. Frontend validation is not a contract-level fix.
20. **Which parts are deployed?** The auction contract and allocation token on BSC testnet 97: v1, v2, flagship v3 and the Judge v3 auction.
21. **Which parts are prototype-only?** The issuer deployment interface (Launch Studio is read-only), encrypted eligibility credentials, the delivery asset, and any mainnet configuration.
22. **What about HCU / scalability?** Measured on chain 97 (HCULimit `getBlockMeter()`): sealed bid 2,395,192 HCU (12% of the 20,000,000 per-tx cap), settle 1,758,192, claim 1,485,192 (v2/v3), claimVested 531,128; emulator maxHandle ~828k is under the 5,000,000 depth cap. A 12-bidder full-lifecycle load test (EnvelAuction.load.t.sol) passes in CI with constant-circuit HCU (same bid/claim HCU for every bidder) and conserved escrow. Fixed 3 slots; larger K costs more per bid; real-network throughput is not yet tested.
23. **Why immutable, no admin?** No rug surface. Trade-off: bugs cannot be patched.
24. **Can you cancel an auction?** No. Bidders can pull refunds after the emergency delay if the auction is not settled.
25. **Can a winner stay hidden?** The contract publishes no winner list or mapping; wallet activity and claim timing remain public.
26. **What stops a seller from shilling?** Nothing trustlessly: the seller cannot bid, but a second wallet could unless the allowlist is independently curated.
27. **What if the token transfer under-delivers?** The bid is the actually received cUSDC handle, not the requested amount, so phantom escrow cannot win.
28. **Business model?** Hypothesis only: a module licence or small settlement fee for launchpads/issuers. No customers or revenue are claimed.
29. **Roadmap?** ERC-7984 delivery asset, encrypted credentials, N-block sales, pro-rata mode, auditor reporting, mobile wallets, audit.
30. **Regulatory posture?** Testnet prototype, mock assets, not an offering; no VASP/CASP registration. Real deployment needs legal and compliance work.
31. **Was AI used?** Yes: built by a solo developer with AI coding assistance. The changes are in the repo, and the owner reviewed and ran them.
