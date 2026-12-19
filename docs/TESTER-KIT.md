# ENVEL tester kit & Main Show runbook

Goal: five to seven genuine voluntary testers (a recommended target, not an eligibility requirement), each with their own wallet, using mock assets only. No payment, no real value, no seed phrases shared.

Two paths:
- **No-wallet path (anyone, 3 minutes):** read-only review of the homepage, Judge Mode, Proof page and Passport.
- **Owner-supervised testnet path (optional, 15 minutes):** seal a bid on the Judge Auction with your own wallet on BSC testnet.

## Recruitment post (X / Discord / HackQuest)

> **Sealed-bid auction testers wanted (BSC testnet, 15 minutes, no real money)**
> ENVEL is a sealed-bid allocation auction on BSC testnet powered by Zama FHE: bids are encrypted, FHE ranks the top 3 on-chain, only the clearing price is made publicly decryptable, and no winner list is published (wallet activity stays public).
> I'm looking for **5–7 voluntary testers** for a live test auction (a target, not a rule):
> • your own wallet (MetaMask/Trust/Rabby), BSC testnet
> • 15 min: mint mock USDC → wrap → seal one bid → later claim
> • no real funds, no KYC, mock assets only
> • you'll get your own encrypted result (winner or refund) and can opt in to being quoted
> Prefer not to use a wallet? You can still review the guided demo and give feedback.
> DM/reply with your BSC testnet address to join. First 7.

## No-wallet review path (send each tester)

1. Open https://rahaman786mys.github.io/envel/ (or the local release candidate).
2. Read the homepage, then open **Judge Mode** and walk the five steps (about 90 seconds).
3. Open **Proof**, then **Passport** for the flagship settlement.
4. Answer the three feedback questions below. No wallet, no funds, nothing to install.

## Owner-supervised testnet path (optional)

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

- Optional: if the Judge Auction has already closed, the owner may deploy a fresh allowlisted `EnvelAuction` (allowlist = the tester addresses, seller = project wallet) with a close time on show day. Deploying a new auction is not required to test the app.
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
