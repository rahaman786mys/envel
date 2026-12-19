# Short-window completed auction - deployment plan (PREPARED, NOT EXECUTED)

**Why:** the Judge Auction closes 2027-01-18 and settles 2027-01-19, after the 2027-01-15 submission deadline. A second, short-window auction that closes and settles **before the Jan 12 freeze** lets judges see a complete lifecycle inside the submission window.

**Status:** plan only. No contract was deployed and no transaction was sent. Deployment requires your explicit approval.

## Proposed parameters

| Parameter | Value | Reason |
|---|---|---|
| Name in docs/UI | **"SPRINT AUCTION"** (distinct from LUMEN GENESIS) | one name per auction |
| Version | v3 (`EnvelAuction` as deployed today) | same source, includes quantity, cap, vesting |
| Bidding closes | **2027-01-09 12:00 UTC** (`1800...` computed at deploy time) | leaves 3 days before freeze |
| Reserve | 1.00 cUSDC (`1000000`) | accessible for testers |
| Wallet cap | 25 tokens | matches the proven demo |
| Vesting start | at close | so vesting claims can be shown Jan 9-10 |
| Cliff / duration | 0 s / 600 s | short enough to demo fully, same as the proven v3 run |
| Allowlist | empty (open) or 7 tester addresses | decide before deploy |
| Auditor | none | optional |
| Emergency delay | 300 s | allows a fast refund test if settlement stalls |

## Commands (run locally, after approval)

Deploy (same script as every deployment; parameters are env vars):

```powershell
cd C:\Users\rhmna\envel\repo\contracts
$ts = [int64](& cast block latest --rpc-url https://bsc-testnet-rpc.publicnode.com --field timestamp 2>$null)
$close = $ts + 86400 * 20   # adjust to hit 2027-01-09 12:00 UTC exactly
$env:DEPLOYER_PRIVATE_KEY = (Get-Content C:\Users\Rhmna\envel\.secrets\burner-deployer.key -Raw).Trim()
$env:CUSDC = '0xbD875FBC6048461f703691793049Da082CeF9e78'
$env:SELLER = '<seller address>'
$env:RESERVE_PRICE = '1000000'
$env:CLOSE_TIME = "$close"
$env:AUDITOR = '0x0000000000000000000000000000000000000000'
$env:EMERGENCY_DELAY = '300'
$env:WALLET_CAP = '25'
$env:REQUIRED_TIER = '0'
$env:VESTING_START = "$close"
$env:CLIFF_DURATION = '0'
$env:VESTING_DURATION = '600'
forge script script/Deploy.s.sol:Deploy --rpc-url https://bsc-testnet-rpc.publicnode.com --broadcast
```

After close (Jan 9, ~12:05 UTC):

```powershell
cd C:\Users\rhmna\envel\repo\scripts
$env:AUCTION='<new address>'; $env:CONTRACT=$env:AUCTION
node settle.js          # requestReveal -> public decrypt b3 -> settle
```

Claims (each tester, or agent with a testnet-only key):

```powershell
$env:AUCTION='<new address>'; $env:KEY_FILE='C:/Users/rhmna/envel/.secrets/w1.key'
node claim.js
node vest.js
```

## Expected cost (measured gas from docs/GAS-MEASUREMENTS.md, at ~0.1 gwei)

| Operation | Gas | tBNB |
|---|---:|---:|
| Deploy | ~3.1M | ~0.0003 |
| Bid + quantity per tester | ~1.9M | ~0.0002 |
| requestReveal | ~0.15M | ~0.00002 |
| settle | ~1.35M | ~0.00014 |
| claim | ~0.84M | ~0.0001 |
| claimVested | ~0.36M | ~0.00004 |

A 7-tester run is well under 0.01 tBNB.

## What you must do locally
1. Approve the deployment.
2. Ensure the deployer wallet holds tBNB (it currently does).
3. Run the deploy command (or let me run it with the local testnet key).
4. Recruit testers / share the address.
5. On Jan 9, let me run settle + claims.

## Risks
- Public RPC timeouts during broadcast (we have retry logic in `scripts/seal.js`; `settle.js` may need a re-send).
- Tester turnout; an open auction needs at least 3 valid bids or it settles as a refunded failed auction (see CONTRACT-BEHAVIOR.md).
- The Judge Auction must remain the flagship "live" entry; the sprint auction is clearly labeled as a completed short-window demonstration.
