import { Section } from "@/components/blocks";
import { Passport } from "@/components/Passport";

export default function PassportPage() {
  return (
    <Section
      headingLevel={1}
      kick="Settlement passport"
      title={<>Public evidence, <span className="italic">tied to one contract.</span></>}
      lead="One page per documented deployment: clearing price, contract parameters and transaction references. It defaults to the completed flagship auction and never includes individual investor outcomes."
    >
      <Passport />
    </Section>
  );
}
