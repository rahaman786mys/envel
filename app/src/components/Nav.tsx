"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { SealMark } from "./SealMark";

const PRODUCTS = [
  { label: "Launch Studio", href: "/studio", desc: "Issuer dashboard" },
  { label: "Investor Cockpit", href: "/app", desc: "Seal a bid" },
  { label: "Settlement Room", href: "/settlement", desc: "Receipts and privacy" },
];

export function Nav() {
  const [open, setOpen] = useState(false);
  const [products, setProducts] = useState(false);
  const btnRef = useRef<HTMLButtonElement | null>(null);
  const menuRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!products) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setProducts(false);
        btnRef.current?.focus();
      }
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [products]);

  useEffect(() => {
    document.body.style.overflow = open ? "hidden" : "";
    return () => {
      document.body.style.overflow = "";
    };
  }, [open]);

  return (
    <>
      <header className="pnav">
        <div className="pnav-in">
          <Link href="/" className="pnav-brand" onClick={() => setOpen(false)} aria-label="ENVEL home">
            <SealMark size={34} />
            <span className="brand-text">
              <span className="word">ENVEL</span>
              <span className="sub">confidential capital formation</span>
            </span>
          </Link>

          <nav className="pnav-links" aria-label="Primary">
            <Link href="/platform">Protocol</Link>
            <div className="dropdown">
              <button
                ref={btnRef}
                className="drop-btn"
                aria-haspopup="menu"
                aria-expanded={products}
                onClick={() => setProducts((v) => !v)}
              >
                Products <span aria-hidden="true">▾</span>
              </button>
              {products && (
                <div className="drop-menu" role="menu" ref={menuRef} onKeyDown={(e) => e.key === "Escape" && (setProducts(false), btnRef.current?.focus())}>
                  {PRODUCTS.map((p) => (
                    <Link key={p.href} href={p.href} role="menuitem" onClick={() => setProducts(false)}>
                      <b>{p.label}</b>
                      <span>{p.desc}</span>
                    </Link>
                  ))}
                </div>
              )}
            </div>
            <Link href="/proof">Proof</Link>
            <Link href="/docs">Docs</Link>
            <Link href="/judge" className="judge-link">Judge Mode</Link>
          </nav>

          <div className="pnav-cta">
            <Link className="pbtn pbtn--wax pbtn--sm" href="/app">Launch App</Link>
            <button className="pnav-burger" aria-label={open ? "Close menu" : "Open menu"} aria-expanded={open} onClick={() => setOpen((v) => !v)}>
              {open ? "Close" : "Menu"}
            </button>
          </div>
        </div>
        <div className="testnet-bar">
          <span><i className="t-dot" />TESTNET · MOCK ASSETS · BNB SMART CHAIN 97</span>
          <span className="t-right">prototype · not an offering</span>
        </div>
      </header>

      {open && (
        <div className="mobile-menu" role="dialog" aria-modal="true" aria-label="Menu">
          {[
            ["Protocol", "/platform"],
            ["Launch Studio", "/studio"],
            ["Investor Cockpit", "/app"],
            ["Settlement Room", "/settlement"],
            ["For Issuers", "/issuers"],
            ["For Investors", "/investors"],
            ["Privacy", "/privacy"],
            ["Proof", "/proof"],
            ["Docs", "/docs"],
            ["Judge Mode", "/judge"],
          ].map(([label, href]) => (
            <Link key={href} href={href} onClick={() => setOpen(false)}>{label}</Link>
          ))}
          <div className="mm-foot">
            <a href="https://github.com/rahaman786mys/envel" target="_blank" rel="noreferrer">GitHub</a>
            <a href="https://x.com/envel_xyz" target="_blank" rel="noreferrer">X</a>
          </div>
        </div>
      )}
    </>
  );
}
