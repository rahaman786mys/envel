import asyncio, os
import edge_tts

OUT = r"C:\Users\rhmna\envel\repo\app\footage\audio2"
os.makedirs(OUT, exist_ok=True)
VOICE = "en-US-GuyNeural"

LINES = [
    ("v1", "In every token launch, the market sees too much."),
    ("v2", "Bids are public. Whales get watched. One leaked screenshot anchors the next negotiation. Commit and reveal does not fix it: two transactions, griefing, and every bid becomes public before settlement."),
    ("v3", "ENVEL is a confidential token launch protocol for BNB Chain, powered by Zama's fully homomorphic encryption."),
    ("v4", "Here is the live app on BSC testnet. A bidder seals two encrypted inputs: a requested quantity, and a price. The auction receives ciphertext handles, never numbers."),
    ("v5", "Inside the contract, FHE keeps the top three bids and their encrypted leader indices. Every bid runs the same circuit: comparisons and selections on ciphertext, with no branch, no early exit, and no oracle that says whether you are winning."),
    ("v6", "When the auction closes, anyone can request the reveal. Exactly one handle becomes publicly decryptable: the third highest bid, the clearing price. The KMS signs it, and the contract verifies that proof on chain before settling."),
    ("v7", "Here is a real settlement: five sealed bids, one clearing price of seven point one zero cUSDC, and the seller paid automatically."),
    ("v8", "Claiming is winner-blind. Each bidder calls the same function. FHE checks whether their index matches one of the encrypted leaders, computes the wallet-capped allocation and the refund, and stores them encrypted for that bidder only. Winners are never named. A winner sees their allocation, a loser sees a full refund, and the explorer sees the same call and the same events for both."),
    ("v9", "Then the allocation vests privately: vested amount, claimed amount and claimable amount all stay encrypted, and only the bidder can decrypt them."),
    ("v10", "The result: the market can verify that the rules were followed, without learning the bids, the allocations, or who won."),
    ("v11", "Private demand. Public fairness. Five bids in, one price out, winners never named."),
    ("v12", "ENVEL. Testnet prototype, mock assets, no real value. Live on BSC testnet, open source on GitHub, built for the Zama track of the BNB Privacy Hackathon."),
]

async def main():
    for name, text in LINES:
        path = os.path.join(OUT, name + ".mp3")
        await edge_tts.Communicate(text, VOICE).save(path)
        print("saved", path)

asyncio.run(main())
