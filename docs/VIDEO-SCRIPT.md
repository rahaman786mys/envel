# ENVEL product film — 2:55–3:00 script (owner-recordable)

Goal: one continuous, truthful film using the real ENVEL interfaces. Own voice preferred.
Every shot is either **LIVE INTERACTION** (a real wallet action the owner records) or
**HISTORICAL REPLAY** (the Glass Vault explaining a completed auction). Never label the replay
as a fresh transaction, and never fabricate a wallet interaction.

Capture: 1920×1080, clean browser profile, 100% zoom, captions burned in + SRT.

| Time | Beat | Visual | Voiceover | On-screen label |
|---|---|---|---|---|
| 00:00–00:15 | The financial problem | Homepage hero, then a token-sale order book | "A token sale is a price-discovery problem. But a public order book turns your strategy into everyone's information." | ENVEL · confidential capital formation |
| 00:15–00:35 | Why public bids expose strategy | AuctionComparison in **Transparent** mode (9.80 / 8.40 / 7.10 / 6.40), then the sealed mode | "When every bid is public, competitors can read demand, copy the leader and front-run the next round. Commit-reveal only moves the leak: everything is revealed before settlement." | Illustrative example · not on-chain data |
| 00:35–01:00 | ENVEL and Zama FHE | Glass Vault scene 2 (compute without revealing), then the permission role explorer | "ENVEL is a sealed-bid auction for token sales on BNB Chain. Bid price and quantity are encrypted in the browser, ranked by Zama FHE without exposing the inputs, and settled at one public clearing price. The contract publishes no winner list; wallet activity stays public." | FHE · encrypted inputs |
| 01:00–01:30 | Genuine testnet interaction | **PENDING OWNER FOOTAGE.** Live wallet on chain 97: wrap mock USDC, seal a bid on the Judge Auction, show the BscScan handle (no amount). If unavailable, see the no-wallet alternative below. | "Here is a real sealed bid on BSC testnet: one transaction, a ciphertext handle, no number." | LIVE · BSC Testnet 97 · mock assets |
| 01:30–02:00 | Glass Vault historical settlement replay | Judge Mode step 2, scenes 1–5: envelopes, gold paths, b3 disclosure, receipt, evidence panel | "This is a historical replay of a completed auction, not a live transaction. Five sealed inputs, FHE ranking, one handle made publicly decryptable at requestReveal, then settle verifying the KMS proof on chain. Clearing price: 6.00 cUSDC." | HISTORICAL REPLAY · explanatory animation |
| 02:00–02:25 | Independent settlement verification and Passport | Proof page flagship card → Passport: clearing price, settle tx, KMS proof row, source verification row | "Verification is two separate checks: the KMS proof authenticates the decryption of the stored handle, and Sourcify matches source code. Neither is a security audit. This deployment is not yet source-verified." | KMS proof ≠ source verification ≠ audit |
| 02:25–02:45 | Product depth and limitations | Cockpit (v1 vs flagship), Studio tabs, privacy table | "Bidders decrypt only their own outcome. The seller gets delivery access to winning allocations, never bid prices. Optional auditor access exists only where a deployment grants it. Public metadata can still allow inference, especially in small auctions." | Confidential, not anonymous |
| 02:45–02:58 | Closing statement | Homepage CTA + Judge Auction address + repo | "ENVEL: private demand, public fairness. Try the guided demonstration with no wallet, or seal a bid on the Judge Auction. Testnet prototype, mock assets, not audited, not an offering." | envel · github.com/rahaman786mys/envel |

## No-wallet alternative for 01:00–01:30

If no real wallet footage is available, replace that block with a read-only walk-through and keep the
same duration:
- Judge Auction cockpit (`/app/?a=0xB9B1…7f3f`): context row, reserve, cap, closing time, "no wallet connected" state.
- Proof page: flagship settlement summary and the version cards.
- Label it **READ-ONLY · NO WALLET CONNECTED**, and say "here is the open Judge Auction as anyone can inspect it", not "here is a bid I placed".

## Production notes

- Record the Glass Vault replay from Judge Mode step 2; it is always labeled historical replay on screen.
- Do not record an unwrap on camera; do not show any individual test-wallet outcome.
- Do not claim the animation is a live transaction, an audit, or mainnet readiness.
- Music: YouTube Audio Library / Pixabay. Never a synthetic Windows voice.
- End card: site URL, repo URL, X handle, and the testnet/mock/no-value line.
