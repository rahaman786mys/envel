# ENVEL — confidential capital formation on BNB Chain

> **Testnet prototype — not audited, not legal- or mainnet-ready. No real tokens, funds, or value. Mock assets only. Nothing here is an offer, solicitation, or investment advice. ENVEL is not a VASP/CASP or registered intermediary.**

**ENVEL is a confidential capital-formation protocol for BNB Chain. It uses Zama FHE to keep bid prices, requested quantities, allocations, refunds, and vesting balances private while exposing a verifiable settlement receipt.**

An issuer offers allocation blocks to allowlisted bidders. Each bidder seals **one encrypted bid and one encrypted requested quantity** in two encrypted inputs. On-chain FHE ranks the encrypted top three and enforces a **wallet cap inside the ciphertext** at claim (`allocation = won ? min(quantity, cap) : 0`), then vests each allocation privately. At close, **only one number ever leaves the envelope: the clearing price (`b3`)**. The contract does not publish a winner list (wallet activity remains public): each claimer proves their own outcome inside FHE and receives an encrypted refund plus an encrypted allocation.

**Private demand. Public fairness. 5 bids in. 1 price out. No winner list published.**

Built for the **BNB Privacy Hackathon — Zama track (Confidential Onchain Finance, Season 6)**.

## Status — in active build (Dec 18 → Jan 15, 2027)

| Gate | Target | Status |
|---|---|---|
| G0 repo + CI + accounts | Dec 18 | ✅ repo + CI green, X profile, HackQuest profile, workshop RSVP |
| G1 FHEVM chain-97 spike + Zama workshop | Dec 22 | 🟡 in progress: live sealed bids accepted on chain 97; single-handle reveal/settle/claim next |
| G2 `EnvelAuction` + allocation token + local tests | Dec 24 | 🟡 contract + 22 local tests passing; live deploy verified (Sourcify) |
| G2b live 5-bid settled lifecycle on BSC testnet 97 | Dec 28 | 🟡 5 sealed bids live on auction `0x1C65…Add` and `0x9F6b…a39`; settle/claims in progress |
| G3 public app + two-wallet + mobile E2E | Jan 5 | 🟡 Next.js app builds + static export; GitHub Pages deploy in progress |
| G4 docs + docs-verify CI + Judge Auction | Jan 9 | 🟡 docs written (architecture, confidentiality, mechanism, testing, runbook) |
| G5 real 2:55 product film + X thread | Jan 10–11 | ⬜ |
| Main Show (7 testers) + submit | Jan 11–12 | ⬜ |

Live on BSC testnet 97:
- `EnvelAuction` (verified via Sourcify): [`0x9F6be7eEcB55Fe740744A72c190E3721BCF1ca39`](https://testnet.bscscan.com/address/0x9F6be7eEcB55Fe740744A72c190E3721BCF1ca39)
- earlier auctions: `0xc606dA46C84BDb4887044901e38dBDB6465de667`, `0x1C650811de08388c75d88Aa0dBD4865793110Add`
- cUSDCMock `0xbD875FBC6048461f703691793049Da082CeF9e78` · USDCMock `0xf468c93b4f9c5fc72698d0674b7c5c61ced124dc`
- all tx hashes: `contracts/deployments/97.json`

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
| Winner identity | **Never named** | Own outcome only | Computes in FHE | Inferable if enabled | Private after claim (delivery) |
| Refund & allocation | Encrypted transfer | Own after claim | Computes | Yes (if enabled) | Allocation only |

Honest leaks: wallet address, timing, bid count, wrap amounts (shield ahead in uniform chunks; unwrap after claim is public), claim timing, KMS threshold trust. **Not anonymity / not a mixer.**

## Repository layout

```
envel/
├── contracts/          Foundry + @fhevm/forge + Zama FHEVM v0.14.9 (solc 0.8.27, cancun)
│   ├── src/            EnvelAuction.sol, EnvelAllocationToken.sol
│   ├── test/           unit, acl, adversarial, fuzz, invariant, fork, proof replay
│   ├── script/         Deploy, SeedDemo, keeper helpers
│   └── deployments/    97.json (BSC testnet addresses + tx hashes)
├── app/                Next.js 15 + core @zama-fhe/sdk + wagmi/viem (Public view / My view)
├── docs/               ARCHITECTURE, CONFIDENTIALITY+THREAT-MODEL, TESTING, MECHANISM
├── .github/workflows/  ci.yml, fork.yml, pages.yml
├── brand/              theme tokens + final key art (copied as needed)
└── README.md
```

## Quickstart (contracts)

Requires Foundry 1.5+ (tested 1.7.1), Node 22+ for the app.

```bash
cd contracts
forge soldeer install
forge test -vv
```

Contracts live on **BSC testnet (chain ID 97)**. cUSDCMock: `0xbD875FBC6048461f703691793049Da082CeF9e78` · USDCMock: `0xf468c93b4f9c5fc72698d0674b7c5c61ced124dc` · FHEVM stack addresses via `ZamaMultiChainConfig` (`@fhevm/solidity/config/ZamaConfig.sol`). All addresses will be verified and recorded in `contracts/deployments/97.json` once deployed.

## Links

- X: [@envel_xyz](https://x.com/envel_xyz)
- Live app (GitHub Pages): https://rahaman786mys.github.io/envel/
- Judge Auction v3 (open until Jan 18 2027 12:00 UTC): [`0xB9B116e13C44383cd5b05caD7Be52e1EBE4E7f3f`](https://testnet.bscscan.com/address/0xB9B116e13C44383cd5b05caD7Be52e1EBE4E7f3f) · view at `?a=0xB9B116e13C44383cd5b05caD7Be52e1EBE4E7f3f`
- Settled 5-bid demo auction: [`0x9F6be7eEcB55Fe740744A72c190E3721BCF1ca39`](https://testnet.bscscan.com/address/0x9F6be7eEcB55Fe740744A72c190E3721BCF1ca39) · view at `?a=0x9F6be7eEcB55Fe740744A72c190E3721BCF1ca39`
- 2:55 pitch film: coming by Jan 11

## Disclosures

- **Pre-work:** a 68-second concept animation (Dec 2026, labeled CONCEPT DEMO) predated the build and guided the narrative; all contracts, tests, frontend, on-chain activity, and the final video are produced Dec 18, 2026 – Jan 14, 2027. The concept animation is **not** used as product proof and contradicts the final design on several claims (old reveal set, BNB/cUSDC mix, HCU estimate).
- **Mechanism honesty:** `b3` is a **stop-out uniform price** (all winners pay the lowest winning bid), *not* Vickrey. Unit-demand bidders can shade toward the expected cutoff; we do not claim truth-telling is dominant. Ties are FIFO. Fixed 3 blocks. Allowlist is per-address, not personhood. Vickrey `b4`, N-lot and pro-rata are roadmap only.
- **Testnet only:** no real tokens, funds, or value; mock cUSDC; not an offering; not audited; not legal- or mainnet-ready. Production deployment would require token classification, VASP/CASP/FIU-IND registration, KYC/AML/sanctions, Travel Rule, independent audit.

## License

MIT
