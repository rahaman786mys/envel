export function SealMark({ size = 38 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 64 64" aria-hidden="true">
      <defs>
        <radialGradient id="seal-bg" cx="34%" cy="28%" r="80%">
          <stop offset="0%" stopColor="#ffe7a8" />
          <stop offset="26%" stopColor="#ffd67a" />
          <stop offset="52%" stopColor="#ffb224" />
          <stop offset="78%" stopColor="#c97f10" />
          <stop offset="100%" stopColor="#6f4205" />
        </radialGradient>
        <linearGradient id="seal-ring" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#ffd67a" />
          <stop offset="100%" stopColor="#8a5a12" />
        </linearGradient>
      </defs>
      <circle cx="32" cy="32" r="30" fill="#0a0e16" stroke="url(#seal-ring)" strokeWidth="1.6" />
      <circle cx="32" cy="32" r="22.5" fill="url(#seal-bg)" />
      <circle cx="32" cy="32" r="18.5" fill="none" stroke="rgba(90,42,0,.55)" strokeWidth="1.4" strokeDasharray="1 3" />
      <text
        x="32"
        y="33.5"
        textAnchor="middle"
        dominantBaseline="middle"
        fontFamily="Fraunces, Georgia, serif"
        fontWeight="700"
        fontSize="26"
        fill="#3a1d00"
      >
        E
      </text>
    </svg>
  );
}
