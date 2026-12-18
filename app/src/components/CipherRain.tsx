"use client";

import { useEffect, useRef } from "react";

const HEX = "0123456789abcdef";

/** Faint drifting hexadecimal dust behind the hero. Deterministic, pauses for reduced motion. */
export function CipherRain() {
  const ref = useRef<HTMLCanvasElement | null>(null);
  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    let w = 0;
    let h = 0;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      w = rect.width;
      h = rect.height;
      canvas.width = Math.floor(w * dpr);
      canvas.height = Math.floor(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();
    window.addEventListener("resize", resize);

    const rnd = (() => {
      let s = 20261218;
      return () => {
        s = (s * 1664525 + 1013904223) % 4294967296;
        return s / 4294967296;
      };
    })();

    type G = { x: number; y: number; v: number; size: number; a: number; warm: boolean; ch: string; tick: number };
    const glyphs: G[] = Array.from({ length: 90 }, () => ({
      x: rnd(),
      y: rnd(),
      v: 0.008 + rnd() * 0.03,
      size: 9 + rnd() * 10,
      a: 0.05 + rnd() * 0.16,
      warm: rnd() < 0.42,
      ch: HEX[Math.floor(rnd() * 16)],
      tick: Math.floor(rnd() * 40),
    }));

    let raf = 0;
    let t = 0;
    const draw = () => {
      ctx.clearRect(0, 0, w, h);
      for (const g of glyphs) {
        if (t % 30 === g.tick % 30) g.ch = HEX[Math.floor(rnd() * 16)];
        const y = ((g.y + t * g.v * 0.02) % 1) * h;
        ctx.font = `${g.size}px "JetBrains Mono", Consolas, monospace`;
        ctx.fillStyle = g.warm ? `rgba(255,190,90,${g.a})` : `rgba(111,227,255,${g.a})`;
        ctx.fillText(g.ch, g.x * w, y);
      }
      t += 1;
      if (!reduce) raf = requestAnimationFrame(draw);
    };
    draw();
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("resize", resize);
    };
  }, []);
  return <canvas ref={ref} className="cipher-rain" aria-hidden="true" />;
}
