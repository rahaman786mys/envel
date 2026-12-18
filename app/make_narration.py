import asyncio, os
import edge_tts

OUT = r"C:\Users\rhmna\envel\repo\app\footage\audio"
os.makedirs(OUT, exist_ok=True)
VOICE = "en-US-GuyNeural"

LINES = [
    ("n1", "Token launches leak their demand curve: public bids, snipers, watched whales."),
    ("n2", "ENVEL seals every bid. Encrypted in your browser, ranked on-chain by Zama's fully homomorphic encryption."),
    ("n3", "This is the first complete ENVEL auction on BNB Chain testnet: five sealed bids, and exactly one number came out. The clearing price: 7.10 cUSDC."),
    ("n4", "The winners were never named, and the losing bids stay sealed forever."),
    ("n5", "Every claim was the same transaction. FHE decided the outcome inside the ciphertext, and only each bidder can decrypt their own result."),
    ("n6", "ENVEL. Five bids in. One price out. Winners never named."),
    ("n7", "Testnet prototype, mock assets, no real value."),
]

async def main():
    for name, text in LINES:
        path = os.path.join(OUT, name + ".mp3")
        await edge_tts.Communicate(text, VOICE).save(path)
        print("saved", path, os.path.getsize(path))

asyncio.run(main())
