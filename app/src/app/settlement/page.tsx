import { Section } from "@/components/blocks";
import { SettlementRoom } from "@/components/SettlementRoom";

export default function SettlementPage() {
  return (
    <Section
      headingLevel={1}
      kick="Settlement Room"
      title="Every claim has a transaction."
      lead="Live Judge Launch status, the privacy table, and settlement receipts for the deployed ENVEL versions on BSC testnet 97."
    >
      <SettlementRoom />
    </Section>
  );
}
