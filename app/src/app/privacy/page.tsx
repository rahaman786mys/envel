import Link from "next/link";
import { Section } from "@/components/blocks";
import { PrivacyTable, Limitations } from "@/components/sections";

export default function PrivacyPage() {
  return (
    <>
      <Section
        headingLevel={1}
        kick="Privacy"
        title={<>Confidential, <span className="italic">not anonymous.</span></>}
        lead="ENVEL hides the contents of the book, not the existence of participants. Here is exactly what is public, who can decrypt what, and what we never claim."
      >
        <PrivacyTable />
        <p className="small mt-2">
          Auditor access is optional and only exists if an independent auditor was configured at deployment; the seller can
          never be the auditor and never receives bid amounts. Seller access is limited to the allocation, for delivery.
        </p>
      </Section>

      <Section
        kick="How privacy works"
        title="Encrypt the inputs. Compute on ciphertext. Reveal one number."
        lead="Zama FHEVM keeps values encrypted even during computation, and a threshold KMS signs the single public decryption."
      >
        <div className="grid-3">
          <div className="pcard"><div className="num">Input</div><h3>Sealed in the browser</h3><p>The wallet encrypts the price and the quantity; the contract receives handles and verifies input proofs.</p></div>
          <div className="pcard"><div className="num">Compute</div><h3>Ranking without decryption</h3><p>FHE compares and selects on ciphertext to maintain the top three and their encrypted leaders, and to apply the cap and vesting.</p></div>
          <div className="pcard"><div className="num">Output</div><h3>Minimum disclosure</h3><p>Only b3 is made publicly decryptable; the KMS proof is verified on-chain. Everything else stays ACL-scoped.</p></div>
        </div>
      </Section>

      <Section kick="Boundaries" title="What stays public.">
        <Limitations />
      </Section>
    </>
  );
}
