import { Section } from "@/components/blocks";
import { JudgeMode } from "@/components/JudgeMode";

export default function JudgePage() {
  return (
    <Section
      headingLevel={1}
      kick="Judge Mode"
      title="ENVEL in 90 seconds."
      lead="A guided tour of the problem, the confidential computation, a completed settlement and what you can verify yourself. No wallet needed."
    >
      <JudgeMode />
    </Section>
  );
}
