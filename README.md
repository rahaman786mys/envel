# ENVEL — confidential capital formation on BNB Chain

![Network](https://img.shields.io/badge/network-BSC%20Testnet%2097-c9a227?style=flat-square)
![FHE](https://img.shields.io/badge/FHE-Zama%20FHEVM-7a5e0d?style=flat-square)
![Contracts](https://img.shields.io/badge/contracts-Foundry%2033%20tests-2f6f4f?style=flat-square)
![App](https://img.shields.io/badge/app-Next.js%20%C2%B7%2049%20Vitest-383126?style=flat-square)
![License](https://img.shields.io/badge/license-MIT-9d3028?style=flat-square)

> **Testnet prototype — not audited, not legal- or mainnet-ready. No real tokens, funds, or value. Mock assets only. Nothing here is an offer, solicitation, or investment advice. ENVEL is not a VASP/CASP or registered intermediary.**

**ENVEL is a confidential capital-formation protocol for BNB Chain. It uses Zama FHE to keep bid prices, requested quantities, allocations, refunds, and vesting balances private while exposing a verifiable settlement receipt.**

An issuer offers allocation blocks to allowlisted bidders. Each bidder seals **one encrypted bid and one encrypted requested quantity** in two encrypted inputs. On-chain FHE ranks the encrypted top three and enforces a **wallet cap inside the ciphertext** at claim (`allocation = won ? min(quantity, cap) : 0`), then vests each allocation privately. At close, **only one bid-derived number is intentionally made publicly decryptable: the clearing price (`b3`)**. The contract does not publish a winner list (wallet activity remains public): each claimer proves their own outcome inside FHE and receives an encrypted refund plus an encrypted allocation.

**Private demand. Public fairness. Sealed bids in. One price out. No winner list published.**

Built for the **BNB Privacy Hackathon — Zama track (Confidential Onchain Finance, Season 6)**.

## At a glance

| | |
|---|---|
| Network | BNB Smart Chain Testnet (chain 97) · mock cUSDC |
| Mechanism | Sealed-bid allocation auction · 3 winning positions |
| Price rule | Stop-out uniform price = third-highest qualifying bid (`b3`) |
| Privacy | Zama FHEVM · encrypted bid and requested quantity · one public clearing price |
| Not published | Winner list (wallet activity remains public) |
| Contracts | Immutable `EnvelAuction` + allocation token · no owner, pause or upgrade |
| App | Next.js static export served from GitHub Pages under `/envel` |

**Visual identity:** cream financial paper, charcoal vault, antique gold, wax red, editorial serif (Fraunces) with Space Grotesk and JetBrains Mono, and original sealed-envelope artwork. Scoped styles live in `app/src/styles/r5*.css`; interactive surfaces in `app/src/components`.

## Status (2026-12-20)

| Area | Status |
|---|---|
| Testnet lifecycle | ✅ v1, v2 and flagship v3 auctions settled on chain 97; Judge Auction v3 open |
| Contract tests | ✅ 33 Foundry tests passing (1 fork-only test skipped) |
| App tests | ✅ 49 Vitest tests · 168-check browser interaction regression · 108/108 responsive combinations |
| App release candidate | ✅ built and verified under the `/envel/` base path (branch `feat/envel-release-candidate`) |
| Source verification | 🟡 v1 and Judge v3 verified on Sourcify; v2 and flagship v3 not yet verified |
| Product film + X thread | ⬜ owner action |
| HackQuest submission | ⬜ owner action (draft in `docs/HACKQUEST-SUBMISSION.md`) |

### Deployment-specific evidence

| Version | Address | Source verification | Settlement |
|---|---|---|---|
| v1 | `0x9F6be7eEcB55Fe740744A72C190E3721BCF1ca39` | Sourcify ✓ | Settled, 7.10 cUSDC (5 bids) |
| v2 | `0x987C2c4F70593ce0EDF4226Ac4Ef45b52b41f889` | Not verified | Settled, 6.00 cUSDC (3 bids) |
| flagship v3 | `0xeE557Ac5eBb60D4e7c26097d202776D7080FB89E` | Not verified | Settled, 6.00 cUSDC (3 bids) |
| Judge v3 | `0xB9B116e13C44383cd5b05caD7Be52e1EBE4E7f3f` | Sourcify ✓ | Open until 18 Jan 2027 12:00 UTC |

Source verification is per deployment address and is separate from the KMS settlement proof. Every transaction hash is in `contracts/deployments/97.json`.

## How it works (design)

1. **Deploy** an immutable `EnvelAuction`: 3 blocks, reserve `R ≥ 1`, `closeTime`, fixed allowlist (empty = open demo), optional independent `auditor` (not seller, not a bidder), configurable `emergencyDelay`. No owner, admin, pause, proxy, withdraw or cancel.
2. **Bid** with cUSDC (ERC-7984 mock): bidder wraps mock USDC → cUSDC and calls `confidentialTransferAndCall` — one transaction. The auction receives the **actually transferred encrypted handle** in `onConfidentialTransferReceived` and inserts it into the encrypted top-3 via `FHE.gt` + `FHE.select` (3 comparisons, 10 selects; encrypted leader **indices**, not addresses). Bids below `R` never beat the initialized slots; strict `>` means earliest bid keeps ties.
3. **Close:** permissionless `requestReveal()` calls `FHE.makePubliclyDecryptable(b3)` on **one handle only** and stores its `bytes32` handle.
4. **Settle:** anyone submits the raw SDK `abiEncodedClearValues` + KMS proof to `settle(bytes clearValues, bytes proof)`. `FHE.checkSignatures` verifies against the **stored** handle (never caller-supplied handles); `p = b3`; if `p < R` the auction fails; else seller is paid `3 × p` in cUSDC and `clearingPrice = p`.
5. **Claim (winner-blind):** bidder calls `claim()`. FHE computes `won = eq(myIndex,l1) | eq(myIndex,l2) | eq(myIndex,l3)`, `pay = select(won,p,0)`, `refund = bid - pay`, `alloc = select(won,1,0)`. The same call and events apply to every claimer; `refundOf` + `allocationOf` (and the encrypted allocation token amount 1/0) are readable only by the bidder. Losing bids stay sealed forever.
6. **Seller fulfillment:** `claim()` grants `FHE.allow(allocation, seller)` so the seller privately decrypts only the winning allocations for delivery — never bid amounts. Optional independent auditor sees bids/refunds/allocations for reconciliation.
7. **Confidential vesting:** after the auction claim, each winner's encrypted allocation becomes a private vesting position. `claimVested()` computes `vested = allocation × elapsed / duration` inside FHE after a cliff, and `claimable = max(vested − claimed, 0)`; the bidder can claim repeatedly and decrypt only their own claimable amount. The seller never sees the vesting balance.
8. **Emergency:** after `closeTime + emergencyDelay` with `!settled`, `emergencyRefund()` cancels settlement and lets each bidder pull their full bid without KMS.

**Confidentiality summary**

| Data | Public | Bidder | Auction + FHEVM | Auditor (optional) | Seller |
|---|---|---|---|---|---|
| Params, bidder address/time/count, wrap amounts | Yes | Yes | Yes | Yes | Yes |
| Bid amount | Handle only | Own | Compute only | All (if enabled) | Never |
| Running top-3 + leader indices | Handle only | No | `allowThis` only | No | Never |
| Clearing price `b3` | After settle (KMS-signed) | Yes | Yes | Yes | Yes |
| Winner identity | Not published as a list | Own outcome only | Computes in FHE | Inferable if enabled | Private after claim (delivery) |
| Refund & allocation | Encrypted transfer | Own after claim | Computes | Yes (if enabled) | Allocation only |

Honest leaks: wallet address, timing, bid count, wrap amounts (shield ahead in uniform chunks; unwrap after claim is public), claim timing, KMS threshold trust. **Not anonymity / not a mixer.**

## Repository layout

```
envel/
├── contracts/          Foundry + @fhevm/forge + Zama FHEVM v0.14.9 (solc 0.8.27, cancun)
│   ├── src/            EnvelAuction.sol
│   ├── test/           unit, adversarial, fuzz, vesting, fork-debug
│   ├── script/         Deploy.s.sol
│   └── deployments/    97.json (BSC testnet addresses + tx hashes)
├── app/                Next.js 15 + Zama SDK + wagmi/viem (12 routes, static export)
├── docs/               Architecture, confidentiality, mechanism, evidence, submission
├── .github/workflows/  ci.yml, pages.yml
├── brand/              theme.css, theme.json
└── README.md
```

## Quickstart (contracts and app)

Requires Foundry 1.5+ (tested 1.7.1), Node 22+ and pnpm for the app.

```bash
cd contracts
forge soldeer install
forge test -vv        # 33 passed, 1 fork-only test skipped

cd ../app
pnpm install
pnpm typecheck
pnpm vitest run       # 49 passed
NEXT_PUBLIC_BASE_PATH=/envel pnpm build   # static export in app/out
```

Contracts live on **BSC testnet (chain ID 97)**. cUSDCMock: `0xbD875FBC6048461f703691793049Da082CeF9e78` · USDCMock: `0xf468c93b4f9c5fc72698d0674b7c5c61ced124dc` · FHEVM stack addresses via `ZamaMultiChainConfig` (`@fhevm/solidity/config/ZamaConfig.sol`). All deployment addresses are recorded in `contracts/deployments/97.json`.

## Guided demonstration (no wallet)

Open `/judge/` for the five-step demonstration: the transparent-vs-sealed comparison, the Glass Vault historical replay, the completed settlement summary, an evidence checklist and a readiness page. The Glass Vault replay is an explanatory animation of the completed flagship auction, **not a live transaction**. The homepage and `/proof` are readable without a wallet. To take part on testnet, use `/app/` with an injected wallet on chain 97 (mock assets only).

## Screenshots

Actual captures of this release candidate (more in `docs/screenshots/`):

![Corrected illustrative comparison and flagship settlement](docs/screenshots/01-correctness.jpg)

![Financial accuracy: cockpit, Studio, permissions, Passport](docs/screenshots/03-financial-accuracy.jpg)

![Mobile final](docs/screenshots/04-mobile-final.jpg)

## Docs

| Document | What it covers |
|---|---|
| [ARCHITECTURE](docs/ARCHITECTURE.md) | Components, data flow, deployment shape |
| [CONFIDENTIALITY](docs/CONFIDENTIALITY.md) | What is public, encrypted and inferable; threat model |
| [MECHANISM](docs/MECHANISM.md) | Sealed-bid ranking, settlement and failure rules |
| [CONTRACT-BEHAVIOR](docs/CONTRACT-BEHAVIOR.md) | Reserve, cap, claim and emergency semantics |
| [TRUST-ASSUMPTIONS](docs/TRUST-ASSUMPTIONS.md) | FHEVM, KMS and off-chain trust |
| [DEMO-EVIDENCE](docs/DEMO-EVIDENCE.md) | Canonical per-deployment evidence and corrections |
| [PRODUCTION-READINESS](docs/PRODUCTION-READINESS.md) | What is complete, partial, required or disabled |
| [GAS-MEASUREMENTS](docs/GAS-MEASUREMENTS.md) | Receipt-based gas; HCU distinguished |
| [TESTING](docs/TESTING.md) | Test strategy and coverage |
| [DEMO-RUNBOOK](docs/DEMO-RUNBOOK.md) | How to run the demonstration |
| [VIDEO-SCRIPT](docs/VIDEO-SCRIPT.md) | 2:55–3:00 owner-recordable film script |
| [JUDGE-QA](docs/JUDGE-QA.md) | Concise answers to likely judge questions |
| [HACKQUEST-SUBMISSION](docs/HACKQUEST-SUBMISSION.md) | Paste-ready submission draft |
| [SUBMISSION-CHECKLIST](docs/SUBMISSION-CHECKLIST.md) | Dated release and submission gates |
| [TESTER-KIT](docs/TESTER-KIT.md) | No-wallet and owner-supervised tester paths |
| [X-THREAD](docs/X-THREAD.md) · [X-POSTS](docs/X-POSTS.md) | Launch thread and posts (drafts, not published) |
| [SHORT-WINDOW-AUCTION-PLAN](docs/SHORT-WINDOW-AUCTION-PLAN.md) | Optional future deployment plan (not executed) |

## Links

- X: [@envel_xyz](https://x.com/envel_xyz)
- Live app (GitHub Pages): https://rahaman786mys.github.io/envel/
- Judge Auction v3 (open until Jan 18 2027 12:00 UTC): [`0xB9B116e13C44383cd5b05caD7Be52e1EBE4E7f3f`](https://testnet.bscscan.com/address/0xB9B116e13C44383cd5b05caD7Be52e1EBE4E7f3f) · view at `?a=0xB9B116e13C44383cd5b05caD7Be52e1EBE4E7f3f`
- Flagship settled v3 auction: [`0xeE557Ac5eBb60D4e7c26097d202776D7080FB89E`](https://testnet.bscscan.com/address/0xeE557Ac5eBb60D4e7c26097d202776D7080FB89E)
- Settled v1 demo auction: [`0x9F6be7eEcB55Fe740744A72c190E3721BCF1ca39`](https://testnet.bscscan.com/address/0x9F6be7eEcB55Fe740744A72c190E3721BCF1ca39) · view at `?a=0x9F6be7eEcB55Fe740744A72c190E3721BCF1ca39`
- 2:55 pitch film: owner action (script in `docs/VIDEO-SCRIPT.md`)

## Disclosures

- **Solo development with AI assistance:** the project is developed by its owner with AI coding assistance (OpenCode agents); every published claim, test result and transaction reference was verified by the owner before publication.
- **Pre-work:** a 68-second concept animation (Dec 2026, labeled CONCEPT DEMO) predated the build and guided the narrative; all contracts, tests, frontend, on-chain activity, and the final video are produced Dec 18, 2026 – Jan 14, 2027. The concept animation is **not** used as product proof and contradicts the final design on several claims (old reveal set, BNB/cUSDC mix, HCU estimate).
- **Mechanism honesty:** `b3` is a **stop-out uniform price** (all winners pay the lowest winning bid), *not* Vickrey. Unit-demand bidders can shade toward the expected cutoff; we do not claim truth-telling is dominant. Ties are FIFO. Fixed 3 blocks. Allowlist is per-address, not personhood. Vickrey `b4`, N-lot and pro-rata are roadmap only.
- **Testnet only:** no real tokens, funds, or value; mock cUSDC; not an offering; not audited; not legal- or mainnet-ready. Production deployment would require token classification, VASP/CASP/FIU-IND registration, KYC/AML/sanctions, Travel Rule, independent audit.

## License

MIT
