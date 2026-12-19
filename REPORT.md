# ENVEL - complete build report

**Project:** ENVEL - confidential capital formation on BNB Chain (sealed-bid allocation auctions with FHE).
**Event:** BNB Privacy Hackathon - Zama track (Zama Developer Program Season 6).
**Builder:** solo human + AI agent, India. **Testnet:** BNB Smart Chain Testnet (chain 97).
**Deadline:** Jan 15 2027 23:59 UTC. **Report updated:** Dec 19 2026.
**Status:** product built, proven on chain, and presented as a multi-surface website. Final submission evidence (X post, testers, voice, HackQuest Submit) is user-side and pending.

---

## Links

| What | Link |
|---|---|
| Code | https://github.com/rahaman786mys/envel |
| Live app | https://rahaman786mys.github.io/envel/ |
| Proof | https://rahaman786mys.github.io/envel/proof/ |
| Settlement Room | https://rahaman786mys.github.io/envel/settlement/ |
| Launch Studio | https://rahaman786mys.github.io/envel/studio/ |
| Investor Cockpit | https://rahaman786mys.github.io/envel/app/ |
| Docs | https://rahaman786mys.github.io/envel/docs/ |
| X | https://x.com/envel_xyz |
| Judge Auction v3 | https://testnet.bscscan.com/address/0xB9B116e13C44383cd5b05caD7Be52e1EBE4E7f3f |
| Deployment record | `contracts/deployments/97.json` (mirror: `app/src/config/97.json`) |

---

## 1. What ENVEL is

ENVEL is a confidential capital-formation protocol for BNB Chain. It uses Zama FHE to keep bid prices, requested quantities, allocations, refunds and vesting balances private while exposing a verifiable settlement receipt.

- Investors submit an **encrypted bid price** and an **encrypted requested quantity**.
- On-chain FHE ranks the top three, filters by reserve, enforces a **wallet cap** and computes **winner-blind allocations and refunds**, then manages **private vesting**.
- At close, **only b3 (the third-highest bid = clearing price)** becomes publicly decryptable; the threshold KMS signs it and the contract verifies the proof on chain.
- **Winners are never named.** Same claim call and events for everyone; only the bidder decrypts their own outcome.

**Tagline:** Private demand. Public fairness.
**Not:** anonymous, a mixer, Vickrey, mainnet-ready, audited, or an offering.

---

## 2. Product surfaces (website)

1. **Launch Studio** (`/studio`) - issuer dashboard reading the live Judge Auction: status, network, encrypted bid count, public reveals, winner names (never), reserve, cap, vesting settings, clearing price, aggregate proceeds, claim tracking, Settlement Room link. Individual bidder data is never exposed. The create-launch form is explicitly a prototype interface (parameters are fixed at deployment).
2. **Confidential Sale Engine** (`/platform`) - the FHE core: encrypted inputs, ranking, reserve filtering, caps, winner-blind allocation, refunds, vesting, and the one-number reveal.
3. **Investor Cockpit** (`/app`) - connect, switch to chain 97, mint mock USDC, wrap to cUSDC, seal quantity, seal price, submit sealed bid, decrypt only your own results, claim and vest.
4. **Settlement Room** (`/settlement`) - live status, settlement timeline, privacy table and transaction-backed receipts for v1/v2/v3.

Routes: `/` · `/platform` · `/issuers` · `/investors` · `/privacy` · `/proof` · `/docs` · `/app` · `/studio` · `/settlement` (all static export, GitHub Pages, base path `/envel`).

---

## 3. Lifecycle

01 CREATE (issuer rules) → 02 SEAL (price + quantity) → 03 COMPUTE (FHE ranking, caps) → 04 SETTLE (only clearing price revealed) → 05 CLAIM (private allocation + refund) → 06 VEST (private linear vesting) → 07 PROVE (settlement receipt).

---

## 4. Contract capabilities

`contracts/src/EnvelAuction.sol` - immutable, **no owner/admin/pause/cancel/withdraw/proxy**.

| Layer | Capability |
|---|---|
| v1 | sealed bid, encrypted top-3 + encrypted leader indices, one-handle b3 reveal, stored-handle KMS settlement, winner-blind claim, seller allocation-only ACL, optional auditor ACL, emergency refund |
| v2 | encrypted requested quantity, public wallet cap enforced inside FHE at claim (`allocation = won ? min(q, cap) : 0`), public allowlist tiers |
| v3 | confidential vesting: `vested = allocation × elapsed / duration` in FHE after a cliff, `claimable = max(vested − claimed, 0)`, repeatable claims, `fullyClaimed` guard, bidder-only ACL |

Safety properties: actual received cUSDC handle is the bid; slots start at `R-1` so sub-reserve bids cannot enter; settle accepts no caller-supplied handles and is replay-guarded; seller cannot bid; failed auctions refund fully; direct transfers to the contract are stuck (documented).

---

## 5. Deployments (BSC testnet 97)

| Artifact | Address | Result |
|---|---|---|
| **Judge Auction v3** (open) | `0xB9B116e13C44383cd5b05caD7Be52e1EBE4E7f3f` | reserve 1 cUSDC, cap 100, closes Jan 18 2027 12:00 UTC, settles Jan 19, 30-day vesting from close, **Sourcify-verified**, 2 sealed test bids |
| v1 settled demo | `0x9F6be7eEcB55Fe740744A72c190E3721BCF1ca39` | 5 bids → only b3 = **7.10**; seller 21.30; 2 losers sealed; 0 winner names; Sourcify-verified |
| v2 cap demo | `0x987C2c4F70593ce0EDF4226Ac4Ef45b52b41f889` | w1 asked 50 → got **25**; w3 20; w5 10 (not yet verified) |
| v3 vesting demo | `0xeE557Ac5eBb60D4e7c26097d202776D7080FB89E` | clearing 6.00; allocations 10/15/25; w1 vested 25, w2 15 fully claimed (not yet verified) |
| E2E run | `0xdE2b2E22d038E43d8AC86F7Ac54AE7c560cC156f` | full lifecycle incl. vesting (see §7) |

Mock assets: **cUSDCMock** `0xbD875FBC6048461f703691793049Da082CeF9e78` · **USDCMock** (public mint) `0xf468c93b4f9c5fc72698d0674b7c5c61ced124dc`.
Faucet: BNB Chain Support Telegram bot `@bnbchain_official_bot` (0.1 tBNB/day).

---

## 6. Tests and build

```
cd contracts && forge test --no-match-contract ForkDebug
→ 33 tests passed, 0 failed  (4 suites)
cd app && pnpm typecheck && pnpm build
→ clean; static export of 10 routes
```
- 33 Foundry tests on the FHEVM emulator: lifecycle/economics, reserve masking, failed auction refunds, ties, double/seller bids, unfunded bid, emergency refund, settle/claim guards, replay, tampered clear value, allowlist, constructor guards, ACL boundaries, only-b3-public, HCU snapshot, differential fuzz vs plaintext reference, max uint64, vesting (cliff/linear/full, failed auction, bidder-only readability).
- Chain-97 fork harness reproduces real cUSDCMock receiver semantics.
- GitHub Actions CI: contracts job green, app job green.
- HCU snapshot (emulator): bid ≈1.5M, claim ≈1.2M. Real HCU must be measured on chain; no unmeasured number is published.

---

## 7. Full chain-97 E2E (fresh v3 auction `0xdE2b…156f`, cap 25, vesting 600s)

| Step | Tx |
|---|---|
| w1 commit quantity | `0xb3998465d6ee99fa4ef740e8c2b8a4c06051387b346f1a4573b8ec840772331a` |
| w1 sealed bid (3.00, qty 10) | `0xb73a37c5c07ff15b9f166b4bde5f64b4ab4ab2d1d663f7c3a2822380d8e91a9b` |
| w2 commit quantity | `0x819d69219c00537032335ac4107e8ae59d92248de4aa69b5d467855bb2f470ea` |
| w2 sealed bid (5.00, qty 20) | `0x018f2eb31ae3f897b2f83819bd9c6873c473c8fe9cd238702b46eb5a8eef3ea1` |
| w4 commit quantity | `0xe3652afff5d02382c91f3eee6fa1f303b3773655bb52f6b16cc49cfcda5c6fd3` |
| w4 sealed bid (4.00, qty 50) | `0x129659c95cb22deefdb26011194d01c8d6ec8fe33a4b913b1ae3abbc038f389a` |
| requestReveal (only b3) | `0x6935256e9811f975a1ba04f4589442384f2b2a4ae8dc1863a77da5f37385220d` |
| settle (KMS proof) → clear **3.00 cUSDC** | `0xeb8a83d6726b35194609c02046d0ee4d97dba511de4d10d48d38f8041b3267a9` |
| w1 claim → refund 0, allocation 10 | `0xdaf73c32c595721957644e5c709fbe1efb9f81a4dbf9c741f96645f2db2f334c` |
| w2 claim → refund 2.00, allocation 20 | `0x764708b52a6a9b56095e2ef8c4cad2d31e3e3defbcaef5f3cc99f28c76b96745` |
| w4 claim → refund 1.00, allocation 25 | `0xd03cae29342f95a104079487c819b5a15c1521f1649070c413578636c8737ba8` |
| w1 vested #1 → claimable 5 | `0x330be9d0d9b69ff407df2ac29fccd0918b012982c1f9fa35ed9d07b1366e0f60` |
| w2 vested #1 → claimable 10 | `0x6fc92d732efa3adc92d0e95fe75e197801fee9be354f13a822c04f354e0ff8cd` |
| w4 vested #1 → claimable 13 | `0xa437de80dc2784c80e55140fcb0510e84bd31ed1df9513ea1fd64a65e03fde0b` |
| w1 vested #2 → 5, fully claimed | `0xf605393594e85bc288322f1c1eae027f224b5ea4470ae05b1710648855c5a5fa` |
| w2 vested #2 → 10, fully claimed | `0xc7b7d16e9ebf3fd1bf62972b442e1c197b3acb62fe1a7e96acb43b1434d6da5c` |
| w4 vested #2 → 12, fully claimed | `0x3c203ff2a86442a23bc598f75c10e58873f90ba0fcab5f8e121f4b1301190cb7` |

Reconciliation: w4 allocation 25 = 13 + 12 (time-based rounding), w2 20 = 10 + 10, w1 10 = 5 + 5. The clearing price was the only revealed value; the seller was paid 3 × 3.00 = 9.00 cUSDC, and every claimer received an encrypted cUSDC transfer.

---

## 8. Privacy and security

**Public:** parameters, bidder addresses, timing, bid count, wrap activity, clearing price after settlement, vesting schedule.
**Encrypted:** bid prices, quantities, running top-3, leader indices, winner identity, refunds, allocations, vesting balances.
**Who can decrypt:** bidder sees own handles; the contract computes; the seller gets allocation-only access for delivery; an optional independent auditor (never the seller, never a bidder) can reconcile if configured at deploy; the KMS sees only b3 at settle.

Evidence: `grep` over the app source finds no `console.*`, no `localStorage`, no analytics; the only URL state is the public auction address (`?a=`). Decryption is explicit user action only. ACL denial tests cover the boundaries.

---

## 9. Design

Editorial "sealed ledger" identity: cream paper, black ink, charcoal panels, wax-red and gold accents; **Fraunces** display, **Space Grotesk** UI, **JetBrains Mono** data. Hero stage with canvas cipher rain, 3D parallax envelope, vault rings, stamping wax seal; ciphertext marquee; count-up figures; scroll reveals; perforated cream settlement receipt. Motion respects `prefers-reduced-motion`. Full notes in `docs/DESIGN.md`.

---

## 10. Honest limitations

- Confidential, not anonymous; not a mixer.
- Testnet prototype with mock assets; not audited; not legal- or mainnet-ready; not an offering.
- Allowlist tiers are public; encrypted eligibility credentials are roadmap.
- Stop-out uniform price is not Vickrey; bidders may shade.
- Vesting is an internal encrypted ledger; an ERC-7984 delivery asset is roadmap.
- KMS and the FHEVM coprocessor are trusted for correctness; the proof binds handles and cleartexts.
- Two encrypted inputs mean two wallet confirmations (Zama input proofs bind the caller and verifying contract).
- Public RPC is intermittently slow; production needs a reliable RPC.

---

## 11. Remaining (user-side)

1. Post the X launch thread (`docs/X-THREAD.md`).
2. Recruit 7 testers (`docs/TESTER-KIT.md`).
3. Voice for the final 2:55 film (or approve synthetic); draft exists (`app/ENVEL-pitch-film-draft2.mp4`).
4. HackQuest profile links + final Submit (`docs/HACKQUEST-SUBMISSION.md`).

---

## 12. Verification commands

```
cd contracts; forge test --no-match-contract ForkDebug
cd app; pnpm typecheck; pnpm build
python app/link_crawl.py          # 0 broken internal links
python app/shots.py              # mobile 390px + desktop screenshots
gh workflow run pages.yml -R rahaman786mys/envel
cast code 0xB9B116e13C44383cd5b05caD7Be52e1EBE4E7f3f --rpc-url https://bsc-testnet-rpc.publicnode.com
```
