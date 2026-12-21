# Local demo notes (BSC testnet 97)

## Fixed facts

| Item | Value |
|---|---|
| Chain | BNB Smart Chain Testnet (97) · RPC `https://bsc-testnet-rpc.publicnode.com` (scripts accept `RPC` as a comma-separated list; default includes BNB Chain data-seed + drpc fallbacks) |
| cUSDCMock (ERC-7984) | `0xbD875FBC6048461f703691793049Da082CeF9e78` |
| USDCMock (ERC-20) | `0xf468c93b4f9c5fc72698d0674b7c5c61ced124dc` |
| App | `app/` — Next.js static export, served from GitHub Pages |
| Node helpers | `scripts/` — `seal.js`, `settle.js`, `claim.js`, `vest.js`, `enc_dump.js` |

## Try it in the app (recommended)

1. Open the live app and switch to BNB Smart Chain Testnet (chain ID 97). Get a little tBNB from a testnet faucet — use a throwaway wallet, never one holding real funds.
2. In the Investor Cockpit, mint mock USDC and wrap it into cUSDC. These are mock assets with no real value.
3. Seal a quantity and a price. Both inputs are encrypted in the browser; the contract receives ciphertext handles only (`cUSDCMock.confidentialTransferAndCall`). Wallet address, timing and wrap amount are public; bid and quantity are not.

Auction parameters are public on chain: reserve price, wallet cap, closing time, vesting schedule. The Judge Auction v3 address and the completed flagship v3 address are listed in the README and in `contracts/deployments/97.json`.

## Run the Node helpers (optional)

```bash
cd scripts
npm install
```

Key files are read from environment variables and must stay local — never commit them (`.secrets/` is git-ignored).

### Sealed bid

```bash
AUCTION=0x... KEY_FILE=.secrets/bidder.key BID_AMOUNT=6000000 BID_QTY=50 node seal.js
```

`seal.js` commits the encrypted requested quantity, then sends the encrypted bid through cUSDC (`confidentialTransferAndCall`), with receipt retries.

### Close → reveal → settle (keeper)

```bash
AUCTION=0x... KEEPER_KEY_FILE=.secrets/keeper.key node settle.js
```

1. reads `phase()`; if closed, sends `requestReveal()` — marks **only `b3`** publicly decryptable and stores its handle;
2. reads `b3Handle()`;
3. `sdk.decryption.decryptPublicValues([handle])` → clear value, raw `abiEncodedClearValues` and `decryptionProof`;
4. sends `settle(abiEncodedClearValues, decryptionProof)` — the contract verifies with `FHE.checkSignatures` and pays the seller `3 × p`.

### Claim (each bidder)

```bash
AUCTION=0x... KEY_FILE=.secrets/bidder.key node claim.js
```

The same `claim()` call applies to every bidder; only the bidder can decrypt their own refund and allocation.

### Vesting claim

```bash
AUCTION=0x... KEY_FILE=.secrets/bidder.key node vest.js
```

Claims the vested portion of a winner's encrypted allocation and decrypts only the caller's claimable amount.

### Encrypted input fixture

`node enc_dump.js <userAddress> <amount>` writes an SDK-encrypted input and proof (`enc-input.json` by default, or `ENC_INPUT_OUT`) for local fork debugging (`contracts/test/ForkDebug.t.sol`). Requires `ENVEL_KEY_FILE` (or `KEY_FILE`).

## Expected outcomes

- Every sealed bid is one encrypted price and one encrypted requested quantity; nothing is decrypted while ranking runs.
- After reveal and settlement, the only bid-derived public number is the clearing price (`b3`).
- No winner list is published; wallet activity and claim timing remain public. Confidential, not anonymous.
