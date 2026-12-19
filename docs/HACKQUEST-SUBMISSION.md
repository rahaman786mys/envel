# HackQuest submission kit (paste-ready)

Project: **ENVEL** · https://github.com/rahaman786mys/envel
Track: **Zama — Confidential Onchain Finance** (BNB Privacy Hackathon)
Deadline: Jan 15 2027 23:59 UTC · target submit: Jan 12

## Required links
| Field | Value |
|---|---|
| Codebase URL | `https://github.com/rahaman786mys/envel` |
| App website URL | `https://rahaman786mys.github.io/envel/` |
| X post URL | (post docs/X-THREAD.md from @envel_xyz, then paste the URL) |
| Video pitch URL | (upload the 2:55 film to YouTube, paste unlisted URL) |

## Project profile (hackquest.io/projects/setup)
- Name: `ENVEL`
- Intro (≤200): `Sealed-bid token sales on BNB Chain. Encrypted bids and quantities; Zama FHE ranks demand, applies the wallet cap and vests allocations. Only the clearing price decrypts; no winner list is published.` (199 characters)
- Sector: `DeFi`, `Infra`
- Tech tags: `React`, `Next`, `Web3`, `Node`, `Solidity`, plus `FHEVM`, `Foundry`, `Zama`
- X(Twitter) link: `envel_xyz`
- MVP link: `https://rahaman786mys.github.io/envel/`
- Project link: `https://github.com/rahaman786mys/envel`
- Deployment details: ecosystem `BNB Smart Chain` · `Testnet` · `EnvelAuction 0x9F6be7eEcB55Fe740744A72c190E3721BCF1ca39` · `https://testnet.bscscan.com/address/0x9F6be7eEcB55Fe740744A72c190E3721BCF1ca39`
- Fundraising status: `Not fundraising. Testnet prototype, mock assets, no real funds, not an offering.`

## Description (paste)

ENVEL is a confidential token-launch protocol for BNB Chain, powered by Zama FHE. It lets a seller offer allocation blocks to allowlisted bidders without leaking anyone's number.

THE PROBLEM
Public bid books and strategic rounds leak demand: visible bids get read by snipers and whales, and one leaked screenshot anchors every negotiation. Commit-reveal adds a second transaction, non-reveal griefing, and exposes every bid during the reveal phase.

HOW IT WORKS
1. Deploy an immutable auction: reserve price, close time, allowlist (+ public tiers), wallet cap, optional independent auditor, vesting schedule. No owner, admin, pause, cancel or withdraw.
2. Each bidder seals an encrypted requested quantity and an encrypted bid (two encrypted inputs). The token moves the actual amount and the auction callback inserts it into an encrypted top-3 using FHE.gt and FHE.select. Bids below reserve never enter.
3. After close anyone calls requestReveal(): exactly ONE handle becomes publicly decryptable, b3, the third-highest bid (clearing price). The KMS signs it and settle() verifies the proof on-chain with FHE.checkSignatures.
4. claim() is winner-blind: FHE checks eq(myIndex, l1|l2|l3), computes the wallet-capped allocation min(quantity, cap) and the refund, then stores them encrypted for the bidder only. No winner list is published (wallet activity remains public); the seller gets allocation-only ACL for delivery.
5. claimVested() vests the encrypted allocation linearly after a cliff: vested = allocation * elapsed / duration in FHE, claimable = max(vested - claimed, 0), repeatable until fully claimed.

CONFIDENTIALITY
Public: params, bidder address/timing/count, wrap amounts, clearing price. Encrypted: bid amounts, quantities, running top-3 and leaders, winner identities, allocations, refunds, vesting balances. Honest leaks are documented; this is confidentiality, not anonymity.

WHY FHE
FHE ranks bids, applies the cap and computes vesting on ciphertext. Only one bid-derived number is intentionally made publicly decryptable, with one bid transaction per bidder and no separate reveal round.

STATUS
Testnet prototype in active build: Solidity + FHEVM v0.14, ERC-7984 cUSDCMock, Foundry (33 tests), Next.js + Zama SDK v3, BSC testnet 97. Mock assets only - not a token offering, no real funds.

## Progress during hackathon (paste)
Dec 18: X profile, HackQuest profile, workshop RSVP, repo + CI.

Dec 18-19: chain-97 spike proved the full lifecycle: cUSDCMock wrap, SDK-encrypted bids accepted by the deployed token, encrypted top-3, single-handle public decrypt, KMS proof verified on-chain by settle(), winner-blind claims, seller proceeds, encrypted refunds. First 5-bid auction settled: clearing 7.10 cUSDC, 2 losing bids sealed forever, no winner list published (wallet activity is public).

Dec 19: v2 with encrypted quantity + FHE wallet cap (live proof: a 50-token request capped to 25) and v3 confidential vesting (encrypted allocation -> vested -> claimable, repeatable private claims). 33 local tests passing; app deployed to GitHub Pages; Judge Auction open until Jan 18.
