import { Section } from "@/components/blocks";
import { AuctionRoom } from "@/components/AuctionRoom";

export default function AppPage() {
  return (
    <Section
      headingLevel={1}
      kick="Investor Cockpit · Live Launch"
      title="Seal a bid in the Judge Auction."
      lead="Mock assets on BNB testnet 97. Two encrypted inputs, one sealed bid, then only your own outcome is decryptable."
    >
      <AuctionRoom />
      <p className="small mt-3">
        Confidential, not anonymous: wallet addresses, timing, bid count, wrap activity and the clearing price are public.
        This is a testnet prototype with mock assets, not an offering.
      </p>
    </Section>
  );
}
