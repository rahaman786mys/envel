# ENVEL X launch thread (v2 - confidential token launches)

Account: **@envel_xyz** · Avatar/header in `brand/`.
Post after the site + settled auction are public. Every claim is backed by chain-97 tx hashes in `contracts/deployments/97.json`.

---

**1/8**
Token launches leak their demand curve: public bids, +1 snipers, watched whales.
ENVEL seals the bids. Encrypted in your browser, ranked on-chain by FHE, and at close only ONE number leaves the envelope: the clearing price. 🧵

**2/8**
Public bids are a free option for snipers: you bid 10, they bid 10.01. Commit-reveal doesn't fix it: 2 txs, non-reveal griefing, and every bid becomes public in the reveal phase.
Sealed-bid auctions solved this in TradFi. FHE makes them native on-chain.

**3/8**
ENVEL: confidential token launches on @BNBCHAIN with @zama_fhe.
Sealed bid + sealed requested quantity. FHE keeps the encrypted top 3, applies the wallet cap inside the ciphertext, and vests each allocation privately. Losers never reveal.

**4/8**
How a bid works: wrap mock USDC → cUSDC, seal your quantity, then seal your price. The auction receives ciphertext handles, never numbers.
FHE.gt + FHE.select maintain the encrypted top 3 and encrypted leader indices. Nothing decrypts during bidding.

**5/8**
At close anyone calls requestReveal(): exactly ONE handle becomes publicly decryptable, b3, the third-highest bid (clearing price). The KMS signs it; settle() verifies the proof on-chain with FHE.checkSignatures.
Not the top bids. Not the winners. One number.

**6/8**
Claim is winner-blind: won = eq(myIndex, l1|l2|l3) computed inside FHE. Same call, same events for everyone.
Winners get min(quantity, wallet cap) allocated and pay the clearing price; losers get a full encrypted refund. Only your wallet decrypts which you are.

**7/8**
Then the allocation vests privately: vested = allocation × elapsed / duration in FHE, claimable = max(vested − claimed, 0), repeatable claims. The seller never sees your vesting balance.
Flagship v3 settled on BSC testnet: clearing 6.00 cUSDC, 3 sealed bids, no winner list published (wallet activity is public).
Honest leaks: addresses, timing, count, wrap amounts, clearing price. Not anonymous. Not a mixer.

**8/8**
Guided demo, no wallet: https://rahaman786mys.github.io/envel/judge/
Code: https://github.com/rahaman786mys/envel
Judge Auction (open until 18 Jan 2027) → seal a bid yourself: 0xB9B116e13C44383cd5b05caD7Be52e1EBE4E7f3f
Testnet prototype, mock assets, no real value. Built for the Zama track of the BNB Privacy Hackathon.

---

## Rules
- Never say: "zero leaked bids", "nobody sees your bid", "no reveal step", "anonymous", "untraceable", "Vickrey", "mainnet ready".
- Always include the testnet/mock/no-value line and the honest-leaks post.
- Attach media to every post; links in the final post and a reply.
- Do not publish individual test bids.
