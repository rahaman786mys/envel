# ENVEL demo runbook (BSC testnet)

## Fixed facts

| Item | Value |
|---|---|
| Chain | BNB Smart Chain Testnet (97), RPC `https://bsc-testnet-rpc.publicnode.com` |
| cUSDCMock (ERC-7984) | `0xbD875FBC6048461f703691793049Da082CeF9e78` |
| USDCMock (ERC-20) | `0xf468c93b4f9c5fc72698d0674b7c5c61ced124dc` |
| Deployer / seller (spike) | burner-deployer `0xFAe501de460a3e4E9fa69af3301f42b279494f14` |
| Live spike auctions | `0xc606…e667` (1 bid), `0x1C65…Add` (5 bids, 4h window), `0x9F6b…a39` (5 bids, 15-min window) |
| App | `app/` (Next.js static export; public URL via GitHub Pages) |
| Scripts | `scripts/spike.js` (encrypt+bid), `scripts/settle.js`, `scripts/claim.js`, `scripts/enc_dump.js` |

## Zero-to-sealed-bid (bidder)

1. Wallet has tBNB (faucet: BNB Chain Telegram bot `@bnbchain_official_bot`, or a friend).
2. Mint mock USDC: `USDCMock.mint(you, 25000000)` (public mint, 6 decimals).
3. Approve wrapper: `USDCMock.approve(cUSDCMock, 25000000)`.
4. Wrap: `cUSDCMock.wrap(you, 25000000)`.
5. Encrypt & bid: `spike.js` (SDK encrypt bound to cUSDC + your address) → `cUSDCMock.confidentialTransferAndCall(auction, handle, proof, "0x")`.

Do **not** wrap the exact bid immediately before bidding on camera; wrap ahead in uniform chunks.

## Close → reveal → settle (keeper)

```powershell
Set-Location repo\scripts
$env:AUCTION='0x...'
node settle.js
```

`settle.js`:
1. reads `phase()`; if closed, sends `requestReveal()` (marks **only b3** publicly decryptable, stores the handle);
2. reads `b3Handle()`;
3. `sdk.decryption.decryptPublicValues([handle])` → clear value + raw `abiEncodedClearValues` + `decryptionProof`;
4. sends `settle(abiEncodedClearValues, decryptionProof)` → contract verifies with `FHE.checkSignatures` and pays the seller `3 × p`.

## Claim (each bidder)

```powershell
$env:AUCTION='0x...'; $env:KEY_FILE='.secrets/w1.key'  # local, git-ignored key file
node claim.js
```

The same `claim()` call for everyone; only the bidder can decrypt their own refund/allocation.

## Expected numbers (Main Show)

Reserve 5.00 cUSDC · bids 12.40 / 9.80 / 7.10 / 6.40 / 5.20 → clearing **7.10** → seller **21.30** → refunds **5.30 / 2.70 / 0 / 6.40 / 5.20** → 21.30 + 19.60 = 40.90 = Σ bids. Public: clearing price, bid count, two losing bids sealed forever. No winner list is published; wallet activity is public.

## Pre-flight checklist

- [ ] All demo wallets pre-wrapped ≥ 24h before the show.
- [ ] Auction closeTime ≥ 30 min away at start; keeper running.
- [ ] Public decrypt relayer reachable (test on a seeded settled auction).
- [ ] App open signed-out (judge view) and in bidder wallet.
- [ ] Backup: recorded clip of a prior settled run + screenshots of BscScan tx hashes.
- [ ] Never show seed phrases, private keys, API keys, or real-fund wallets.
