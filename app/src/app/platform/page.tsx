import Link from "next/link";
import { Section } from "@/components/blocks";
import { EngineFlow, Lifecycle } from "@/components/sections";

export default function PlatformPage() {
  return (
    <>
      <Section
        headingLevel={1}
        kick="Platform"
        title={<>One protocol, <span className="italic">four surfaces.</span></>}
        lead="ENVEL is confidential capital-formation infrastructure: an encrypted sale engine with issuer, investor and settlement surfaces on top."
      >
        <div className="grid-4">
          {[
            ["Launch Studio", "/studio", "Issuer rules, live sale status, public aggregates only."],
            ["Confidential Sale Engine", "/platform", "The FHE core that ranks demand and applies allocation rules."],
            ["Investor Cockpit", "/app", "Seal inputs, decrypt only your own outcomes."],
            ["Settlement Room", "/settlement", "Transaction-backed receipts and the privacy table."],
          ].map(([t, h, d]) => (
            <div className="pcard" key={t}>
              <h3>{t}</h3>
              <p>{d}</p>
              <div className="flex mt-2">
                <Link className="pbtn pbtn--ink pbtn--sm" href={h}>Open</Link>
              </div>
            </div>
          ))}
        </div>
      </Section>

      <Section
        kick="Sale engine"
        title="What the FHE core does."
        lead="Every operation below runs on ciphertext. The circuit is constant: no branch, no early exit and no oracle that says whether a bidder is winning."
      >
        <EngineFlow />
      </Section>

      <Section kick="Lifecycle" title="Create, seal, compute, settle, claim, vest, prove.">
        <Lifecycle />
      </Section>
    </>
  );
}
