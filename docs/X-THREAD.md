# ENVEL X launch thread (draft)

Account: **@envel_xyz** · Avatar/header: `brand/envel-avatar-final.png` / `brand/envel-x-header-safe.png`
Post only after the site + settled auction are public. Every claim below is backed by chain-97 tx hashes in `contracts/deployments/97.json`.

---

**1/8**
Every token launch leaks its demand curve: public bids, +1 snipers, watched whales.
ENVEL seals the bids. Encrypted in your browser, compared on-chain by FHE, and at close only ONE number leaves the envelope: the clearing price. 🧵
[attach 20s screen recording: bid → sealed]

**2/8**
Public bids are a free option for snipers: you bid 10, they bid 10.01. Commit–reveal fixes nothing: 2 txs, non-reveal griefing, and every bid becomes public in the reveal phase before settlement.
Sealed-bid solved this in TradFi. FHE makes it native on-chain.

**3/8**
ENVEL: sealed-bid allocation auctions on @BNBCHAIN using @zama_fhe.
3 allocation blocks. One encrypted bid per allowlisted wallet. FHE keeps the encrypted top 3 on-chain. All winners pay one clearing price. Losers never reveal.

**4/8**
How a bid works: wrap mock USDC → cUSDC, then ONE confidentialTransferAndCall.
The contract receives a ciphertext handle, not a number. FHE.gt + FHE.select update the encrypted top 3 and encrypted leader indices. No decrypt during bidding.
[BscScan screenshot: bid tx]

**5/8**
At close, anyone calls requestReveal(). ONLY b3 (the 3rd-highest bid = clearing price) becomes publicly decryptable. The KMS signs it; settle() verifies the proof on-chain.
Not the top bids. Not the winners. One number.
[settle tx]

**6/8**
Claim is winner-blind: won = eq(myIndex, l1|l2|l3) computed inside FHE.
Same call, same events for every claimer. Winner #1 decrypted "1 block + 5.30 refund"; a loser decrypted "0 + 6.40 refund". Only their wallets can see which.
[claim tx]

**7/8**
First 5-bid auction on BSC testnet just settled: clearing price 7.10 cUSDC, 3 blocks filled, 2 losing bids still sealed, zero winner addresses published.
Honest leaks: addresses, timing, bid count, wrap amounts (wrap ahead!), clearing price. Not anonymous. Not a mixer.

**8/8**
Live: https://rahaman786mys.github.io/envel/
Code: https://github.com/rahaman786mys/envel
Judge Auction open until Jan 18 → try a sealed bid yourself.
Testnet prototype, mock assets, no real value. Built for the Zama track of the BNB Privacy Hackathon.
[tag @zama_fhe @BNBCHAIN]

---

## Rules
- Never say: "zero leaked bids", "nobody sees your bid", "no reveal step", "anonymous", "untraceable", "Vickrey", "truth-telling is dominant", "mainnet ready".
- Always include the testnet/mock/no-value line and the honest-leaks post.
- Attach media to every post; put links in the final post (and in a reply).
- Do not name individual bids in public posts (they are test wallets; keep the sealed-loser story intact).
