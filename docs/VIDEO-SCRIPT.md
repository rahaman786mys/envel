# ENVEL pitch video — shot list (target 2:45–2:55, 100% live capture)

Rule: every on-screen claim maps to a BscScan tx hash shown in the video description and X thread. No concept animation, no unmeasured numbers, no wrap→bid on camera.

| Time | Beat | Visual (live screen capture) | Voiceover | Proof on screen |
|---|---|---|---|---|
| 0:00–0:12 | Hook | Split-screen: explorer auction page ("5 sealed bids · clearing 7.10 · winners never named") beside a bidder's wallet ("You won 1 block · paid 7.10 · refund 5.30") | "Five bids went in. Only one number came out. And the winners were never named." | ENVEL · BSC TESTNET |
| 0:12–0:25 | Problem | Telegram/DM leak mock + commit–reveal strike list (text cards over screen) | "Token rounds leak their book: public bids, snipers, one leaked screenshot. Commit–reveal still reveals everything before settlement." | "commit–reveal = 2 txs + griefing + full reveal" |
| 0:25–0:40 | Title + what it is | ENVEL key art 3s → live site hero | "ENVEL: sealed-bid allocation auctions for token sales on BNB Chain, powered by Zama FHE." | 3 blocks · reserve · one price |
| 0:40–1:05 | Seal bids | Live wallet: mint mock USDC, wrap to cUSDC (pre-wrapped wallets for other bids), type 12.40 → "Seal my bid" → encrypting → wallet confirm → sealed toast; quick cuts of 4 more sealed bids from other wallets | "One transaction per bid. The amount is encrypted in the browser: the contract receives a handle, not a number." | 5 bid tx hashes ticker |
| 1:05–1:25 | Ciphertext proof | BscScan bid tx: handle + input proof, no amount; auction page: "5 sealed bids", Public view rows "encrypted handle"; My view decrypts own bid | "On BscScan: a handle and a proof. Not the seller, not validators, not other bidders." | contract address |
| 1:25–1:45 | FHE engine | Top-3 diagram (3 gt + 10 select) + measured HCU from a real bid tx | "Every bid runs the same encrypted top-3 update: FHE compares and selects on ciphertext. No branch, no revert oracle." | measured lastHCU |
| 1:45–2:10 | Close → reveal → settle | Live: countdown hits zero → requestReveal() tx → keeper reads b3 handle → KMS public decrypt → settle() tx → 7.10 appears; seller balance +21.30 | "At close, one handle becomes decryptable. Anyone settles with the KMS proof; the contract verifies it on-chain. Clearing price: 7.10." | requestReveal + settle tx; event |
| 2:10–2:35 | Claims | Winner claim tx → decrypts "1 block + 5.30"; loser claim tx → "0 + 6.40"; both same call; explorer shows no winner list | "Every claim is the same call. FHE decides inside. Only your wallet decrypts which you are." | both claim txs side by side |
| 2:35–2:50 | Proof recap + close | Repo CI badge, verified contract, deployment json, site URL + QR | "Live on BSC testnet. Contracts verified. Every transaction is in the description. Testnet prototype, mock assets, no real value." | end card: site · repo · X |

## Production notes
- Own voice preferred; if not, a licensed voice (never Windows Zira). Music: YouTube Audio Library / Pixabay.
- Clean browser profile, 100% zoom, 1920×1080, captions burned in + SRT.
- Pre-wrap all demo wallets ≥24h before; no unwrap on camera.
- Record the settled 5-bid demo auction at `0x9F6be7eEcB55Fe740744A72c190E3721BCF1ca39` (or a fresh Main Show run) and the Judge Auction separately.
