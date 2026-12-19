# ENVEL - complete report

**Project:** ENVEL - sealed-bid allocation auctions for token sales on BNB Chain, powered by Zama FHE.
**Event:** BNB Privacy Hackathon, Zama track (Zama Developer Program Season 6).
**Builder:** solo human + AI agent, India.
**Deadline:** Jan 15 2027 23:59 UTC, judging ends Jan 22 2027.
**Status:** product built and proven live on BSC testnet. Competition entry not submitted yet (user-only steps remain).

---

## Links

| What | Link |
|---|---|
| Code | https://github.com/rahaman786mys/envel |
| Live app | https://rahaman786mys.github.io/envel/ |
| Proof page (every claim = a tx) | https://rahaman786mys.github.io/envel/proof/ |
| X | https://x.com/envel_xyz |
| Judge Auction v3 (open) | https://testnet.bscscan.com/address/0x29Cfd06d42a7eDF98100C3D2654202aa47245EBf |
| Settled demo v1 | https://testnet.bscscan.com/address/0x9F6be7eEcB55Fe740744A72c190E3721BCF1ca39 |
| All addresses + tx hashes | https://github.com/rahaman786mys/envel/blob/main/contracts/deployments/97.json |

---

## What ENVEL is

A seller offers 3 allocation blocks to a set of bidders. Each bidder seals an encrypted bid and an encrypted requested quantity. On-chain FHE keeps the top three values and the encrypted indices of their owners. At close only ONE handle is publicly decryptable: b3, the third-highest bid (clearing price). KMS signs it; the contract verifies the proof on-chain. Winners are never named: at claim FHE checks eq(myIndex, l1|l2|l3), computes the wallet-capped allocation and refund, and stores them encrypted for the bidder only. Allocations then vest privately.

Stop-out uniform price (all winners pay the lowest winning bid). Not Vickrey; no truth-telling claim.

---

## Product layers

| Layer | What it adds |
|---|---|
| v1 | sealed bid, encrypted top-3 + leader indices, one-handle reveal, KMS-proof settle, winner-blind claim, seller allocation-only ACL, optional auditor, emergency refund, no admin |
| v2 | encrypted requested quantity, public wallet cap enforced inside FHE (`allocation = won ? min(qty, cap) : 0`), public allowlist tiers |
| v3 | confidential vesting: `vested = allocation × elapsed / duration` in FHE after a cliff, `claimable = max(vested - claimed, 0)`, repeatable claims, fullyClaimed guard, bidder-only ACL |

---

## Live on BSC testnet 97 (all real transactions)

| Artifact | Address | Result |
|---|---|---|
| Judge Auction v3 (open) | 0x29Cfd06d42a7eDF98100C3D2654202aa47245EBf | reserve 1 cUSDC, cap 100, closes Jan 18 2027 12:00 UTC, settles Jan 19, vesting 30 days |
| v1 settled auction | 0x9F6be7eEcB55Fe740744A72c190E3721BCF1ca39 | 5 sealed bids, only b3 revealed = 7.10 cUSDC, KMS proof verified, seller paid 21.30, 2 losing bids sealed forever, 0 winner names |
| v2 cap demo | 0x987C2c4F70593ce0EDF4226Ac4Ef45b52b41f889 | 3 sealed bids + quantities; w1 asked 50, allocation 25 (cap), w3 20, w5 10 |
| v3 vesting demo | 0xeE557Ac5eBb60D4e7c26097d202776D7080FB89E | 3 sealed bids (10.00/10, 7.00/15, 6.00/50); clearing 6.00; allocations 10/15/25; vested claims w1 25, w2 15 (fully claimed) |

Settlement txs (examples): requestReveal 0x395b0c0e..., settle 0xaa30dacc... (v3); requestReveal 0xa4738733..., settle 0xa8f6a708... (v1). All txs in deployments/97.json.

Mock assets: cUSDCMock 0xbD875FBC6048461f703691793049Da082CeF9e78, USDCMock 0xf468c93b4f9c5fc72698d0674b7c5c61ced124dc.

---

## Tests and verification

- 33 Foundry tests against the FHEVM emulator (TestFhevm): lifecycle and economics, reserve masking, failed auction refunds, ties, double bid/seller bid, unfunded bid, emergency refund, settle/claim guards, replay, tampered clear value, allowlist, constructor guards, ACL boundaries, only-b3 public, HCU snapshot, differential fuzz vs plaintext reference, max uint64, vesting (cliff/linear/full, failed auction, bidder-only readability).
- Chain-97 fork harness reproducing the real cUSDCMock receiver semantics.
- Sourcify verification (creation + runtime match) of the deployed auction.
- HCU snapshot (emulator): bid ~1.5M, claim ~1.2M; real values must be measured on-chain (no unmeasured number is published).

---

## App and design

- Next.js 15 static export on GitHub Pages, wagmi/viem + core Zama SDK v3.9.2.
- Auction room: Public view / My view, four-step seal (mint mock USDC, wrap, seal quantity, seal price), decrypt own bid, request reveal, settle with KMS proof, claim and reveal own result, vesting card (claim vested, decrypt claimable).
- Design system: Fraunces display serif, Space Grotesk UI, JetBrains Mono data; hero with canvas cipher rain, 3D parallax envelope, orbiting rings, stamping wax seal, line-masked headline; ciphertext marquee; count-up figures; scroll reveals; cream perforated settlement receipt; `?a=` auction switcher; mobile responsive.
- Brand: 4K key art, X header (safe zone), circle-safe avatar.

---

## Media and docs

- Film draft 2: `app/ENVEL-pitch-film-draft2.mp4` (2:33, 1080p30): real app footage (home, settled auction, proof page), six mechanism cards, neural narration. Final film needs the live claim split-screen and the user's own voice (or approval).
- Docs in `repo/docs/`: ARCHITECTURE, CONFIDENTIALITY, MECHANISM, TESTING, DESIGN, DEMO-RUNBOOK, X-THREAD, X-POSTS, HACKQUEST-SUBMISSION, TESTER-KIT, VIDEO-SCRIPT, HACKATHON.

---

## What remains (user-only)

1. Post the X launch thread (draft ready).
2. Recruit 7 testers for the Main Show (kit ready).
3. Record your voice for the final 2:55 film (or approve synthetic).
4. Fill HackQuest profile links and click final Submit (paste-ready kit).
5. Optional roadmap: ERC-7984 confidential delivery token, encrypted eligibility credentials.

---

## Honest limits

- Testnet prototype only: mock assets, no real tokens or value, not an offering.
- Not audited, not legal- or mainnet-ready.
- Not anonymous: wallet addresses, timing, bid count, wrap amounts and the clearing price are public. Not a mixer.
- KMS committee and FHEVM coprocessor are trusted for correctness; the proof binds handles and cleartexts.
- Allowlist tiers are public in this MVP (not encrypted credentials).
- Stop-out uniform price is not Vickrey; bidders may shade.
- Public RPC was intermittently slow; production would use a reliable RPC.
