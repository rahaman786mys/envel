import Link from "next/link";
import type { ReactNode } from "react";
import { formatTokenAmount, shortAddress, shortHash } from "@/lib/format";
import { CATEGORY_META, EXPLORER, addressUrl, txUrl, type DemoCategory } from "@/lib/evidence";
import { CopyButton } from "./CopyButton";

/* ---------- status ---------- */
export function StatusChip({ kind, children }: { kind: DemoCategory; children?: ReactNode }) {
  const meta = CATEGORY_META[kind];
  const cls =
    kind === "LIVE_AUCTION" ? "sc sc--live" :
    kind === "COMPLETED_AUCTION" ? "sc sc--done" :
    kind === "HISTORICAL_REPLAY" ? "sc sc--replay" :
    kind === "PROTOTYPE" ? "sc sc--proto" : "sc sc--illus";
  return <span className={cls}>{children ?? meta.label}</span>;
}

export function PrivacyBadge({ level }: { level: "PUBLIC" | "ENCRYPTED" | "AUTHORIZED" | "HISTORICAL" }) {
  const map = {
    PUBLIC: "pb pb--public",
    ENCRYPTED: "pb pb--enc",
    AUTHORIZED: "pb pb--auth",
    HISTORICAL: "pb pb--hist",
  } as const;
  const label = { PUBLIC: "Public", ENCRYPTED: "Encrypted", AUTHORIZED: "Authorized access", HISTORICAL: "Historical" }[level];
  return <span className={map[level]}>{label}</span>;
}

/* ---------- money & addresses ---------- */
export function Money({ raw, decimals = 6, display = 2, unit = "cUSDC", exact = false }: { raw?: bigint | string; decimals?: number; display?: number; unit?: string; exact?: boolean }) {
  const text = exact ? formatTokenAmount(raw, decimals, decimals) : formatTokenAmount(raw, decimals, display);
  return (
    <span className="money">
      {text}
      {unit ? <small>{unit}</small> : null}
    </span>
  );
}

export function Address({ address, explorer = true, full = false }: { address: string; explorer?: boolean; full?: boolean }) {
  return (
    <span className="addr-line">
      <span className="mono" title={address}>{full ? address : shortAddress(address)}</span>
      <CopyButton value={address} />
      {explorer && (
        <a href={addressUrl(address)} target="_blank" rel="noreferrer" aria-label={`Open ${address} on BscScan`}>
          BscScan
        </a>
      )}
    </span>
  );
}

export function TxLink({ hash, label }: { hash: string; label?: string }) {
  return (
    <a className="txlink" href={txUrl(hash)} target="_blank" rel="noreferrer" aria-label={`Transaction ${hash}`}>
      {label ? <span>{label}</span> : null}
      <span className="mono">{shortHash(hash)}</span>
    </a>
  );
}

/* ---------- layout ---------- */
export function SectionHeader({ kick, title, lead }: { kick?: string; title: ReactNode; lead?: ReactNode }) {
  return (
    <div className="sec-head">
      {kick ? <div className="kick"><span className="ln" />{kick}</div> : null}
      <h2 className="h-display h-2">{title}</h2>
      {lead ? <p>{lead}</p> : null}
    </div>
  );
}

export function Stat({ k, v, s, tone = "" }: { k: ReactNode; v: ReactNode; s?: ReactNode; tone?: string }) {
  return (
    <div className={`stat2 ${tone}`}>
      <div className="stat2-k">{k}</div>
      <div className="stat2-v">{v}</div>
      {s ? <div className="stat2-s">{s}</div> : null}
    </div>
  );
}

export function EvidenceRow({ label, children }: { label: ReactNode; children: ReactNode }) {
  return (
    <div className="erow">
      <span>{label}</span>
      <b>{children}</b>
    </div>
  );
}

export function Terminal({ title, meta, children }: { title: ReactNode; meta?: ReactNode; children: ReactNode }) {
  return (
    <div className="term">
      <div className="term-top"><span>{title}</span>{meta ? <span>{meta}</span> : null}</div>
      <div className="term-body">{children}</div>
    </div>
  );
}

export function Receipt({ children, title }: { children: ReactNode; title?: ReactNode }) {
  return (
    <div className="receipt2">
      {title ? <div className="rk">{title}</div> : null}
      {children}
    </div>
  );
}

/* ---------- responsive table ---------- */
export function ResponsiveTable({ head, rows }: { head: ReactNode[]; rows: ReactNode[][] }) {
  return (
    <div className="rtable">
      <table>
        <thead>
          <tr>{head.map((h, i) => <th key={i}>{h}</th>)}</tr>
        </thead>
        <tbody>
          {rows.map((r, i) => (
            <tr key={i}>
              {r.map((c, j) => (
                <td key={j} data-label={String(head[j] ?? "")}>{c}</td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

/* ---------- states ---------- */
export function Skeleton({ w = "100%", h = 14 }: { w?: string | number; h?: number }) {
  return <span className="skel" style={{ width: w, height: h }} aria-hidden="true" />;
}

export function EmptyState({ title, children, action }: { title: ReactNode; children?: ReactNode; action?: ReactNode }) {
  return (
    <div className="empty">
      <div className="empty-title">{title}</div>
      {children ? <p>{children}</p> : null}
      {action}
    </div>
  );
}

/* ---------- misc ---------- */
export function ExternalLink({ href, children }: { href: string; children: ReactNode }) {
  return <a href={href} target="_blank" rel="noreferrer">{children}</a>;
}

export function JudgeModeLink({ className = "" }: { className?: string }) {
  return <Link href="/judge" className={className}>Judge Mode</Link>;
}

export const explorer = EXPLORER;
