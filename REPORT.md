# ENVEL — final report

**Project:** ENVEL, sealed-bid allocation auctions for token sales on BNB Chain, powered by Zama FHE.
**Event:** BNB Privacy Hackathon, Zama track (Zama Developer Program Season 6).
**Builder:** solo human + AI agent, India. **Dates:** Dec 18-19 2026 build; submission deadline Jan 15 2027 23:59 UTC.
**Status:** product built and proven on BSC testnet. Competition entry not yet submitted (user-only steps).

---

## Links

| What | Link |
|---|---|
| Live app | https://rahaman786mys.github.io/envel/ |
| Proof page (every claim = a tx) | https://rahaman786mys.github.io/envel/proof/ |
| Code | https://github.com/rahaman786mys/envel |
| X | https://x.com/envel_xyz |
| Settled demo auction (contract) | https://testnet.bscscan.com/address/0x9F6be7eEcB55Fe740744A72c190E3721BCF1ca39 |
| Open Judge Auction | https://testnet.bscscan.com/address/0xa915F8afCC55dEA29bd3DC2A4ddac3D542BFB815 |
| Deployments + all tx hashes | https://github.com/rahaman786mys/envel/blob/main/contracts/deployments/97.json |
| Mechanism | https://github.com/rahaman786mys/envel/blob/main/docs/MECHANISM.md |
| Confidentiality matrix | https://github.com/rahaman786mys/envel/blob/main/docs/CONFIDENTIALITY.md |
| Architecture | https://github.com/rahaman786mys/envel/blob/main/docs/ARCHITECTURE.md |
| Testing | https://github.com/rahaman786mys/envel/blob/main/docs/TESTING.md |
| Design | https://github.com/rahaman786mys/envel/blob/main/docs/DESIGN.md |
| X thread draft | https://github.com/rahaman786mys/envel/blob/main/docs/X-THREAD.md |
| Tester kit | https://github.com/rahaman786mys/envel/blob/main/docs/TESTER-KIT.md |
| Video shot list | https://github.com/rahaman786mys/envel/blob/main/docs/VIDEO-SCRIPT.md |

---

## What ENVEL is

A seller offers **3 allocation blocks** to a small set of bidders. Each bidder seals **one encrypted bid** plus an **encrypted requested quantity**. On-chain FHE keeps the top three values and the encrypted indices of their owners, and at claim computes **allocation = winner ? min(quantity, walletCap) : 0** without decrypting anything. At close **only one handle is ever publicly decryptable: `b3`, the third-highest bid (the uniform clearing price)**. Winners are never named: at claim, FHE checks `eq(myIndex, l1|l2|l3)` and pays out inside the ciphertext. Allowlist tiers (public in this prototype) can gate participation; encrypted eligibility credentials are roadmap.

**Why it breaks if public:** public bid books leak demand; snipers read bids; a leaked screenshot anchors every strategic round. Commit-reveal still reveals every bid before settlement.

---

## What was built

### Product layers (v1 → v3)
- **v1:** sealed-bid 3-block auction, encrypted top-3, encrypted leader indices, one-handle `b3` reveal, KMS-proof settlement, winner-blind claims, seller allocation-only ACL, optional auditor, emergency refund.
- **v2:** encrypted requested quantity per bidder, public wallet cap enforced **inside FHE** at claim (`allocation = won ? min(quantity, cap) : 0`), public allowlist tiers.
- **v3:** **confidential vesting** — the encrypted allocation becomes a private vesting position (`vested = allocation × elapsed / duration` in FHE after a cliff, `claimable = max(vested − claimed, 0)`, repeatable claims, `fullyClaimed` guard). The seller never sees the vesting balance.

### Smart contract (`contracts/src/EnvelAuction.sol`)
- Immutable auction, **no owner/admin/pause/proxy/cancel/withdraw**.
- Encrypted top-3 values + **encrypted leader indices**; branchless insertion (3 `FHE.gt` + 10 `FHE.select`).
- Slots initialized to `R-1`: bids below reserve never enter; strict `gt` = FIFO ties.
- Bid path uses the **actually received handle** via `confidentialTransferAndCall` callback (phantom-escrow fix); callback returns the encrypted accept flag the deployed cUSDCMock expects.
- `requestReveal()` marks **only `b3`** publicly decryptable and stores its handle.
- `settle(clear, proof)` verifies the KMS proof with `FHE.checkSignatures` against the **stored** handle; reserve checked from the same number; seller paid `3 × p` as three encrypted transfers; replay-guarded.
- **Winner-blind `claim()`**: encrypted refund, encrypted allocation (1/0), seller gets ACL on allocation only (delivery, never bid amounts), optional independent auditor ACL.
- `emergencyRefund()` after a configurable delay if unsettled.
- Deployed runtime: 9,115 bytes.

### Tests (`contracts/test/`)
- **26 passing**: lifecycle/economics, reserve masking + failed auction refunds, ties, double-bid/seller-bid, unfunded bid → actual 0, emergency refund, settle/claim guards + replay, allowlist, constructor guards, ACL boundaries (bidder/auditor/seller/outsider), "only b3 publicly decryptable", HCU snapshot, differential fuzz vs plaintext reference, max uint64.
- Fork debug harness replays an SDK-encrypted input against the real cUSDCMock on a chain-97 fork.
- HCU snapshot (emulator): bid ≈ 1.54M, claim ≈ 1.21M (real values to be measured on-chain; no unmeasured number is published).

### Frontend (`app/`)
- Next.js 15 static export, GitHub Pages.
- wagmi/viem + core `@zama-fhe/sdk` v3.9.2 (encrypt, user-decrypt, public decrypt).
- Auction room: Public view / My view, sealed-bid stepper (mint mock USDC → wrap → seal), decrypt own bid, request reveal, settle with KMS proof, claim & reveal own result.
- Design system: Fraunces display serif, Space Grotesk UI, JetBrains Mono data; hero stage with canvas cipher rain, 3D parallax envelope, orbiting rings, stamping wax seal, line-masked headline; ciphertext marquee; count-up figures; scroll reveals; cream perforated settlement receipt; `?a=` auction switcher.

### Brand & media
- 4K key art, X header (safe-zone), circle-safe avatar (FLUX render via public HF Space + local compositing).
- 57s draft film (`app/ENVEL-draft-film.mp4`): title card → live site capture → proof page → end card, neural narration.
- 14-slide strategy presentation (earlier deliverable).

---

## Live on-chain proof (BSC testnet 97)

Settled auction: **`0x9F6be7eEcB55Fe740744A72c190E3721BCF1ca39`** (Sourcify-verified, creation + runtime match)

| Step | Tx |
|---|---|
| requestReveal (only b3 public) | `0xa4738733e3878b037f2e5ed15964fe6f45d37c11ac1c656eff1e85825a4f33bd` |
| settle (KMS proof verified) | `0xa8f6a708e86b271ec58c2ac9cfb6c10160ba8774970f08b35c8233957435a81d` |
| sealed bid 12.40 | `0xb6679644d298ae0b40390f7a28a37e669b55fa0514350dcd46dd0fbd31568b82` |
| sealed bid 9.80 | `0x5ff72005de5ce3f63542a0bda64a79fa678f89a9d3cb9108bed449163d034388` |
| sealed bid 7.10 | `0x27fbb79cef47e9eaaa0874f52a14430a365b023bbae9fdd82de6f81a9275a5db` |
| sealed bid 6.40 | `0xc102140f1402971de06930c93d5290386ca291de542753932bd3117b48e761e1` |
| sealed bid 5.20 | `0xcc483b67dc5f53062fbadad016bad975d25d0bd80a09194bc9f356a945243a6c` |
| claim winner: refund 5.30, alloc 1 | `0x7ebea45d69a9e8169bd75c1457cbbdbbf48819de09900e226d0f25a43395ad50` |
| claim winner: refund 2.70, alloc 1 | `0xaa83075b0a55532152f79673df1aacb39be827f00dbee0ed6029ef982ba27b26` |
| claim winner: refund 0, alloc 1 | `0x080439e172e39c3573794cef5986b8f20f3f2ce8decdb3a09a230f38b8fa4c0e` |
| claim loser: refund 6.40, alloc 0 | `0x6111d47f9cb8cefc468711a3bb0e2a4d1f4e7acd3f86a230abd523d1d5406252` |
| claim loser: refund 5.20, alloc 0 | `0xd69ac4050233fe97105969e169215300d1752becb005b526a6c16b7be7c5f730` |

Result: clearing price **7.10 cUSDC**, seller proceeds **21.30**, refunds **19.60**; `21.30 + 19.60 = 40.90 = Σ bids`. Two losing bids stayed sealed; no winner address was published.

Judge Auction: **`0xa915F8afCC55dEA29bd3DC2A4ddac3D542BFB815`** (reserve 1 cUSDC, open till Jan 18 2027 12:00 UTC, settles Jan 19; seeded sealed test bids 1.50 `0x4cfa7480…`, 2.00 `0x0e84f560…`).

---

## Current state / remaining

| Item | Status |
|---|---|
| Contracts, tests, live settle/claim proof | done |
| App live + proof page | done |
| Judge Auction | open (settles Jan 19) |
| Brand kit | done |
| Draft film | done (synthetic voice) |
| HackQuest final submission | **pending (user)** |
| X launch thread | **drafted, not posted (user)** |
| Final 2:55 film with own voice + live claim split-screen | **pending (user voice)** |
| 7 real testers / Main Show | **pending** |
| Claimable ERC-7984 allocation token (vs encrypted allocation + seller ACL) | optional upgrade |
| Mobile WalletConnect | optional upgrade |

**Honest limits:** testnet prototype only, mock assets, not audited, not legal- or mainnet-ready. Public data includes wallet addresses, timing, bid count, wrap amounts and the clearing price; not anonymous, not a mixer. Stop-out uniform price is not Vickrey; no truth-telling claim.
