# ENVEL architecture

## Components

| Layer | Tech | Where |
|---|---|---|
| Auction contract | Solidity 0.8.27, FHEVM v0.14.9 (`@fhevm/solidity`), Zama multi-chain config | `contracts/src/EnvelAuction.sol` |
| Allocation asset (MVP) | encrypted `allocationOf` 1/0 stored in auction; stretch: mock ERC-7984 allocation token | `contracts/src/EnvelAuction.sol` |
| Settlement currency | cUSDCMock (ERC-7984 wrapper of USDCMock), BSC testnet 97 | `0xbD87…9e78` / `0xf468…24dc` |
| Frontend | Next.js 15 + wagmi/viem + core `@zama-fhe/sdk` v3 | `app/` (in build) |
| Keeper | Node scripts: `requestReveal → public decrypt(b3) → settle`, claim helper | `scripts/settle.js`, `scripts/claim.js` |
| Deploy | Foundry script, keystore-signed | `contracts/script/Deploy.s.sol`, `contracts/deployments/97.json` |

## Auction state machine

```
open (bids) ──closeTime──▶ closed ──requestReveal()──▶ revealed
                                    ├─ settle(clear, proof) ─▶ settled (success) ─▶ claims
                                    │                        └▶ failed (b3 < R)  ─▶ full refunds
                                    └─ closeTime + emergencyDelay ─▶ emergencyRefund (per bidder)
```

No owner/admin/pause/cancel/withdraw/proxy. Immutable parameters. `requestReveal` and `settle` are permissionless.

## Encrypted state

- `b1..b3` (euint64): running top-3 bid values, `allowThis` only.
- `l1..l3` (euint64): encrypted bid **indices** of the top-3, `allowThis` only.
- `bidOf[addr]` (euint64): **actual amount received** by the token; bidder + auditor (if set) + contract.
- `refundOf[addr]`, `allocationOf[addr]` (euint64): set in `claim`; bidder + contract (+ auditor / seller for allocation).
- `b3Handle` (bytes32): the single handle ever made publicly decryptable.

## Bid path

1. Bidder shields USDCMock → cUSDCMock (ERC-7984 wrapper).
2. Bidder calls `cUSDC.confidentialTransferAndCall(auction, externalAmount, inputProof, data)`.
3. Token clamps to balance, moves funds, calls `onConfidentialTransferReceived(operator, from, amount, data)`.
4. Auction records `amount` (actual received) as the bid, inserts branchlessly into encrypted top-3, returns an encrypted accept flag (`ebool`, allowed to the token) that the token validates.
5. No encrypted value is ever decrypted during bidding; the circuit is constant (no branch, no revert oracle).

## Settlement

1. After close, anyone calls `requestReveal()`: `FHE.makePubliclyDecryptable(b3)`; handle stored.
2. Off-chain (SDK or this repo's keeper): `sdk.decryption.decryptPublicValues([b3Handle])` → `clearValues`, raw `abiEncodedClearValues`, `decryptionProof`.
3. Anyone calls `settle(abiEncodedClearValues, decryptionProof)`: `FHE.checkSignatures([storedHandle], clear, proof)` (reverts if invalid), `p = abi.decode(clear, (uint64))`, replay-guarded; `p < R` ⇒ failed; else seller is paid `3 × p` in cUSDC.

## Claims (winner-blind)

Each bidder calls the same `claim()`: FHE computes `won = eq(idx, l1) | eq(idx, l2) | eq(idx, l3)`, `pay = select(won, p, 0)`, `refund = bid − pay`, `alloc = select(won, 1, 0)`. The contract sends an encrypted cUSDC transfer to the claimer and stores bidder-readable `refundOf` / `allocationOf`. Observers see the same call and event for winners and losers.

## Trust assumptions

- FHEVM coprocessor and threshold KMS are trusted for correctness of FHE ops and public decryption; `checkSignatures` binds the KMS proof to the stored handle and clear value.
- ERC-7984 token is a mock; production would use audited tokens.
- Wallet addresses, timing, bid count, wrap amounts (if wrapped just before bidding), and the clearing price are public. Not anonymity.
