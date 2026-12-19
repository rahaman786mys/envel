import { Section } from "@/components/blocks";
import { SettlementRoom } from "@/components/SettlementRoom";

export default function SettlementPage() {
  return (
    <Section
      headingLevel={1}
      kick="Settlement Room"
      title={<>From sealed demand <span className="italic">to public settlement.</span></>}
      lead="Pick any documented deployment to inspect its status, capabilities, lifecycle, receipts and public transaction references. The completed auctions are historical evidence; the Judge Auction is still open."
    >
      <SettlementRoom />
    </Section>
  );
}
