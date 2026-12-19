import type { ReactNode } from "react";

export function Kick({ children }: { children: ReactNode }) {
  return (
    <div className="kick">
      <span className="ln" />
      {children}
    </div>
  );
}

export function Section({
  id,
  kick,
  title,
  lead,
  children,
  className = "",
  headingLevel = 2,
}: {
  id?: string;
  kick?: string;
  title?: ReactNode;
  lead?: ReactNode;
  children?: ReactNode;
  className?: string;
  /** Semantic heading level. Visual size is unchanged (h-2 class). */
  headingLevel?: 1 | 2;
}) {
  const Heading = headingLevel === 1 ? "h1" : "h2";
  return (
    <section id={id} className={`sec ${className}`}>
      <div className="wrap">
        {(kick || title || lead) && (
          <div className="sec-head">
            {kick && <Kick>{kick}</Kick>}
            {title && <Heading className="h-display h-2">{title}</Heading>}
            {lead && <p>{lead}</p>}
          </div>
        )}
        {children}
      </div>
    </section>
  );
}

export function Card({ title, num, children, dark = false }: { title?: ReactNode; num?: string; children: ReactNode; dark?: boolean }) {
  return (
    <div className={`pcard ${dark ? "dark" : ""}`}>
      {num && <div className="num">{num}</div>}
      {title && <h3>{title}</h3>}
      {children}
    </div>
  );
}

export function StatusPill({ children, tone = "" }: { children: ReactNode; tone?: string }) {
  return <span className={`pchip ${tone}`}>{children}</span>;
}

export function Row({ k, v, tone = "" }: { k: ReactNode; v: ReactNode; tone?: string }) {
  return (
    <div className={`console-row`}>
      <span>{k}</span>
      <b className={tone}>{v}</b>
    </div>
  );
}
