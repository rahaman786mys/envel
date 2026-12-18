const ITEMS = [
  "0x8f3c…a91d",
  "euint64 top3 = ••••••",
  "FHE.gt",
  "0x4be0…77f2",
  "b1 b2 b3 sealed",
  "FHE.select",
  "0xd91a…0c4e",
  "l1 l2 l3 sealed",
  "requestReveal()",
  "b3 = 7.10",
  "checkSignatures ✓",
  "claim() → alloc 1",
  "claim() → alloc 0",
  "refund encrypted",
];

/** One-line ciphertext ticker. Purely decorative; pauses for reduced motion. */
export function Marquee() {
  const row = [...ITEMS, ...ITEMS];
  return (
    <div className="marquee" aria-hidden="true">
      <div className="marquee-track">
        {row.map((t, i) => (
          <span key={i} className={t.includes("7.10") || t.includes("✓") ? "mq hot" : t.includes("alloc") ? "mq cy" : "mq"}>
            {t}
          </span>
        ))}
      </div>
    </div>
  );
}
