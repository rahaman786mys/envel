import { Section } from "@/components/blocks";
import { IssuerDashboard } from "@/components/IssuerDashboard";

export default function StudioPage() {
  return (
    <Section
      headingLevel={1}
      kick="Launch Studio · Issuer"
      title={<>Define the rules. <span className="italic">Watch only what is public.</span></>}
      lead="The issuer view reads the live Judge Auction v3 on BNB testnet 97. Individual bid prices, quantities, refunds, allocations and vesting balances stay encrypted — the configuration form is a labeled prototype."
    >
      <IssuerDashboard />
    </Section>
  );
}
