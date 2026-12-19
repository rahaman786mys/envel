"use client";

import Link from "next/link";
import { useState } from "react";
import { SealMark } from "./SealMark";

const LINKS = [
  { label: "Platform", href: "/platform" },
  { label: "For Issuers", href: "/issuers" },
  { label: "For Investors", href: "/investors" },
  { label: "Privacy", href: "/privacy" },
  { label: "Live Launch", href: "/app" },
  { label: "Proof", href: "/proof" },
  { label: "Docs", href: "/docs" },
];

export function Nav() {
  const [open, setOpen] = useState(false);
  return (
    <header className="pnav">
      <div className="pnav-in">
        <Link href="/" className="pnav-brand" onClick={() => setOpen(false)}>
          <SealMark size={34} />
          <span>
            <span className="word">ENVEL</span>
            <span className="sub" style={{ display: "block" }}>confidential capital formation</span>
          </span>
        </Link>
        <nav className="pnav-links">
          {LINKS.map((l) => (
            <Link key={l.href} href={l.href}>{l.label}</Link>
          ))}
        </nav>
        <div className="pnav-cta">
          <Link className="pbtn pbtn--wax pbtn--sm" href="/app">Launch App</Link>
          <button className="pnav-burger" aria-label="Menu" onClick={() => setOpen((v) => !v)}>
            {open ? "Close" : "Menu"}
          </button>
        </div>
      </div>
      <div className={`pdrawer ${open ? "open" : ""}`}>
        {LINKS.map((l) => (
          <Link key={l.href} href={l.href} onClick={() => setOpen(false)}>{l.label}</Link>
        ))}
        <Link href="/studio" onClick={() => setOpen(false)}>Launch Studio</Link>
        <Link href="/settlement" onClick={() => setOpen(false)}>Settlement Room</Link>
        <Link href="/proof" onClick={() => setOpen(false)}>Proof</Link>
        <a href="https://github.com/rahaman786mys/envel" target="_blank" rel="noreferrer">GitHub</a>
        <a href="https://x.com/envel_xyz" target="_blank" rel="noreferrer">X</a>
      </div>
    </header>
  );
}
