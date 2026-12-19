"use client";

import { useId, useRef, useState } from "react";

type Tone = "ivory" | "charcoal";

/**
 * SealedEnvelope — original inline SVG envelope artwork.
 * Layered paper, triangular flap, two overlapping lower folds, fine gold engraved
 * border, soft contact shadow and a deep red embossed wax seal with an ENVEL E monogram.
 * Decorative: hidden from assistive tech. Pointer tilt is capped at 5°; static on
 * touch devices and under prefers-reduced-motion.
 */
export function SealedEnvelope({
  tone = "ivory",
  size = 200,
  className = "",
  label,
}: {
  tone?: Tone;
  /** rendered height in px (aspect locked at 3:2) */
  size?: number;
  className?: string;
  /** optional visible caption rendered outside the decorative SVG */
  label?: string;
}) {
  const raw = useId();
  const uid = raw.replace(/[^a-zA-Z0-9_-]/g, "");
  const wrapRef = useRef<HTMLDivElement | null>(null);
  const [tapped, setTapped] = useState(false);

  const onMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.pointerType === "touch") return;
    const el = wrapRef.current;
    if (!el) return;
    if (typeof window !== "undefined") {
      if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
      if (!window.matchMedia("(hover: hover) and (pointer: fine)").matches) return;
    }
    const r = el.getBoundingClientRect();
    if (!r.width || !r.height) return;
    const px = (e.clientX - r.left) / r.width - 0.5;
    const py = (e.clientY - r.top) / r.height - 0.5;
    // cap at 5 degrees both axes
    el.style.setProperty("--ry", `${(px * 10).toFixed(2)}deg`);
    el.style.setProperty("--rx", `${(-py * 10).toFixed(2)}deg`);
  };

  const onLeave = () => {
    const el = wrapRef.current;
    if (!el) return;
    el.style.setProperty("--ry", "0deg");
    el.style.setProperty("--rx", "0deg");
  };

  const dark = tone === "charcoal";
  const bodyTop = dark ? "#24251f" : "#fbf6ea";
  const bodyBottom = dark ? "#171814" : "#ede3cd";
  const foldA = dark ? "#1f201b" : "#e9dec6";
  const foldB = dark ? "#282923" : "#f3ead7";
  const edge = dark ? "#4a4535" : "#d8c9a7";
  const line = dark ? "#c9a860" : "#b38f2e";
  const lineSoft = dark ? "rgba(201,168,96,.55)" : "rgba(179,143,46,.55)";

  return (
    <div className={`senv ${className}`} style={{ width: size }}>
      <div
        ref={wrapRef}
        className={`senv-tilt ${tapped ? "is-tapped" : ""}`}
        onPointerMove={onMove}
        onPointerLeave={onLeave}
        onClick={() => setTapped((t) => !t)}
      >
        <svg
          viewBox="0 0 300 200"
          className="senv-svg"
          role="presentation"
          aria-hidden="true"
          focusable="false"
        >
          <defs>
            <linearGradient id={`${uid}-paper`} x1="0" y1="0" x2="0.35" y2="1">
              <stop offset="0" stopColor={bodyTop} />
              <stop offset="1" stopColor={bodyBottom} />
            </linearGradient>
            <linearGradient id={`${uid}-flap`} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" stopColor={dark ? "#2c2d26" : "#fffaf0"} />
              <stop offset="1" stopColor={dark ? "#1c1d18" : "#e7dcc4"} />
            </linearGradient>
            <linearGradient id={`${uid}-foldL`} x1="0" y1="0" x2="1" y2="1">
              <stop offset="0" stopColor={foldA} />
              <stop offset="1" stopColor={bodyBottom} />
            </linearGradient>
            <linearGradient id={`${uid}-foldR`} x1="1" y1="0" x2="0" y2="1">
              <stop offset="0" stopColor={foldB} />
              <stop offset="1" stopColor={bodyBottom} />
            </linearGradient>
            <radialGradient id={`${uid}-wax`} cx="0.36" cy="0.3" r="0.75">
              <stop offset="0" stopColor="#cf6a5c" />
              <stop offset="0.32" stopColor="#a83a30" />
              <stop offset="0.68" stopColor="#8f2820" />
              <stop offset="1" stopColor="#5f1611" />
            </radialGradient>
            <radialGradient id={`${uid}-glint`} cx="0.38" cy="0.28" r="0.5">
              <stop offset="0" stopColor="rgba(255,236,214,.55)" />
              <stop offset="1" stopColor="rgba(255,236,214,0)" />
            </radialGradient>
            <filter id={`${uid}-shadow`} x="-20%" y="-20%" width="140%" height="150%">
              <feGaussianBlur stdDeviation="5" />
            </filter>
            <filter id={`${uid}-soft`} x="-20%" y="-20%" width="140%" height="140%">
              <feDropShadow dx="0" dy="1.4" stdDeviation="1.4" floodColor="#2a0a08" floodOpacity="0.45" />
            </filter>
          </defs>

          {/* soft contact shadow */}
          <ellipse cx="152" cy="186" rx="118" ry="10" fill="rgba(10,8,5,.42)" filter={`url(#${uid}-shadow)`} />

          {/* back paper layer (charcoal / ivory) offset behind */}
          <g transform="rotate(-4 150 100)">
            <rect x="24" y="20" width="256" height="158" rx="4" fill={dark ? "#11120f" : "#d8ccb2"} stroke={edge} strokeWidth="1" />
          </g>

          {/* main envelope body */}
          <rect x="20" y="24" width="260" height="158" rx="4" fill={`url(#${uid}-paper)`} stroke={edge} strokeWidth="1.2" />

          {/* fine engraved border */}
          <rect x="30" y="34" width="240" height="138" rx="2" fill="none" stroke={line} strokeWidth="0.9" opacity="0.9" />
          <rect x="34" y="38" width="232" height="130" rx="1.5" fill="none" stroke={lineSoft} strokeWidth="0.6" strokeDasharray="1.5 3.5" />

          {/* subtle paper edge highlight */}
          <path d="M22 25.5 H278" stroke={dark ? "rgba(255,255,255,.08)" : "rgba(255,255,255,.65)"} strokeWidth="1.2" />

          {/* two overlapping lower folds */}
          <path d="M20 182 V112 L122 152 L152 182 Z" fill={`url(#${uid}-foldL)`} stroke={edge} strokeWidth="0.8" />
          <path d="M280 182 V112 L178 152 L148 182 Z" fill={`url(#${uid}-foldR)`} stroke={edge} strokeWidth="0.8" />
          <path d="M122 152 L150 173 L178 152" fill="none" stroke={line} strokeWidth="0.8" opacity="0.75" />

          {/* triangular flap */}
          <path d="M20 24 H280 L150 118 Z" fill={`url(#${uid}-flap)`} stroke={edge} strokeWidth="1" />
          <path d="M29 31 H271 L150 111 Z" fill="none" stroke={line} strokeWidth="0.8" opacity="0.85" />
          <path d="M150 118 V138" stroke={line} strokeWidth="0.8" strokeDasharray="2 3" opacity="0.7" />

          {/* embossed wax seal with ENVEL E monogram */}
          <g transform="translate(150 114)">
            <path
              d="M-27 -4 C-29 -16 -19 -26 -6 -27 C5 -30 17 -26 22 -17 C30 -11 31 3 27 12 C24 23 13 29 1 29 C-11 31 -23 25 -27 14 C-31 8 -30 3 -27 -4 Z"
              fill={`url(#${uid}-wax)`}
              stroke="#4c110d"
              strokeWidth="1.4"
              filter={`url(#${uid}-soft)`}
            />
            <circle cx="0" cy="1" r="20.5" fill="none" stroke="rgba(255,224,200,.42)" strokeWidth="1" />
            <circle cx="0" cy="1" r="17.5" fill="none" stroke="rgba(60,12,9,.5)" strokeWidth="0.7" />
            <circle cx="-2" cy="-2" r="24" fill={`url(#${uid}-glint)`} />
            {/* E monogram */}
            <path d="M-7 -9 H8 M-7 0 H5 M-7 9 H8 M-7 -9 V9" fill="none" stroke="#f8e8d4" strokeWidth="2.6" strokeLinecap="round" />
            <text
              x="0"
              y="24.5"
              textAnchor="middle"
              fontFamily="'JetBrains Mono', monospace"
              fontSize="5.2"
              letterSpacing="1.4"
              fill="rgba(248,232,212,.8)"
            >
              ENVEL
            </text>
          </g>
        </svg>
      </div>
      {label && <div className="senv-caption">{label}</div>}
    </div>
  );
}
