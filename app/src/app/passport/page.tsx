import { Section } from "@/components/blocks";
import { Passport } from "@/components/Passport";

export default function PassportPage() {
  return (
    <Section
      headingLevel={1}
      kick="Proof Passport"
      title="A settlement certificate you can verify."
      lead="Public evidence only: clearing price, contract addresses and transaction references for one deployment. No investor outcome is ever included."
    >
      <Passport />
    </Section>
  );
}
