import { Section } from "@/components/blocks";
import { IssuerDashboard } from "@/components/IssuerDashboard";

export default function StudioPage() {
  return (
    <Section
      headingLevel={1}
      kick="Launch Studio · Issuer"
      title="Define the rules. Watch only what is public."
      lead="The issuer dashboard reads the live Judge Auction v3 on BNB testnet. Individual bids, quantities, refunds, allocations and vesting balances remain encrypted."
    >
      <IssuerDashboard />
    </Section>
  );
}
