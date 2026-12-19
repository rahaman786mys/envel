# ENVEL tester kit & Main Show runbook

Goal: 7 human testers on the Main Show (at least 2 losers), each with their own wallet, using mock assets only. No payment, no real value, no seed phrases shared.

## Recruitment post (X / Discord / HackQuest)

> **Sealed-bid auction testers wanted (BSC testnet, 15 minutes, no real money)**
> ENVEL is a sealed-bid allocation auction on BSC testnet powered by Zama FHE: bids are encrypted, FHE ranks the top 3 on-chain, only the clearing price ever decrypts, and no winner list is published (wallet activity stays public).
> I'm looking for **7 testers** for a live test auction:
> • your own wallet (MetaMask/Trust/Rabby), BSC testnet
> • 15 min: mint mock USDC → wrap → seal one bid → later claim
> • no real funds, no KYC, mock assets only
> • you'll get your own encrypted result (winner or full refund) and can opt in to being quoted
> DM/reply with your BSC testnet address to join. First 7.

## Tester onboarding (send each tester)

1. Open https://rahaman786mys.github.io/envel/ on desktop or mobile.
2. Connect your wallet → **Switch to BSC testnet (97)** if asked.
3. Get a little tBNB for gas: BNB Chain Support Telegram bot `@bnbchain_official_bot` (send your address) or ask the team.
4. In **My view**: `1 · Mint mock USDC` → `2 · Wrap to cUSDC`.
5. Enter a bid ≥ reserve and press **3 · Seal my bid**. Approve the transaction.
6. That's it. Come back after the close to **Claim and reveal my result**.

Rules: one bid per address; do not wrap right before bidding if you want to avoid linking (we pre-wrap testers); never share a seed phrase.

## Tester consent text

> I agree to test ENVEL on BSC testnet with mock assets (no real funds or value). I consent to my public wallet address and transaction hashes being referenced in the project documentation and demo video. I understand my wallet address is public on-chain. I can be quoted as: ______. I can withdraw consent by writing to the team before submission.

## Main Show plan

- Deploy a fresh allowlisted `EnvelAuction` (allowlist = the 7 tester addresses, seller = project wallet) with a close time on show day.
- Testers pre-wrap identical buffers ≥ 24h before (e.g., each wraps 25 mock USDC).
- Bids suggested by each tester independently (do not script them). Reserve 5 cUSDC so the auction can succeed.
- On close: keeper runs `requestReveal → public decrypt → settle` (scripts/settle.js), then each tester claims (scripts/claim.js or the UI).
- Capture: bid tx hashes, reveal tx, settle tx, 7 claim txs, the public clearing price, and each tester's private outcome screenshot (with consent).
- Backup: recorded pre-show rehearsal + screenshots.

## Feedback form (3 questions)

1. What surprised you about the auction? (free text)
2. How easy was it, 0–10?
3. Would sealed bids matter for a launch you'd join? (yes/no/maybe) + why

## Tester log (fill as they join)

| # | Handle | Address | Wallet | Wrapped? | Bid tx | Claim tx | Outcome (private) | Consent |
|---|---|---|---|---|---|---|---|---|
| 1 | | | | | | | | |
| 2 | | | | | | | | |
| 3 | | | | | | | | |
| 4 | | | | | | | | |
| 5 | | | | | | | | |
| 6 | | | | | | | | |
| 7 | | | | | | | | |
