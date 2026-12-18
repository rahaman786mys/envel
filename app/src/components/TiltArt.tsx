"use client";

import { useEffect, useRef } from "react";

/** Mouse-parallax 3D frame around the envelope art. Pure CSS transforms, no library. */
export function TiltArt({ src, alt }: { src: string; alt: string }) {
  const ref = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let raf = 0;
    let tx = 0;
    let ty = 0;
    let cx = 0;
    let cy = 0;
    const onMove = (e: MouseEvent) => {
      const r = el.getBoundingClientRect();
      tx = (e.clientX - (r.left + r.width / 2)) / r.width;
      ty = (e.clientY - (r.top + r.height / 2)) / r.height;
    };
    const loop = () => {
      cx += (tx - cx) * 0.06;
      cy += (ty - cy) * 0.06;
      el.style.setProperty("--rx", `${(-cy * 9).toFixed(2)}deg`);
      el.style.setProperty("--ry", `${(cx * 12).toFixed(2)}deg`);
      el.style.setProperty("--px", `${(cx * -16).toFixed(1)}px`);
      el.style.setProperty("--py", `${(cy * -12).toFixed(1)}px`);
      raf = requestAnimationFrame(loop);
    };
    window.addEventListener("mousemove", onMove, { passive: true });
    raf = requestAnimationFrame(loop);
    return () => {
      window.removeEventListener("mousemove", onMove);
      cancelAnimationFrame(raf);
    };
  }, []);

  return (
    <div className="tilt" ref={ref}>
      <div className="tilt-inner">
        <img src={src} alt={alt} />
        <div className="tilt-sheen" />
      </div>
      <div className="tilt-glyphs" aria-hidden="true">
        <span style={{ left: "8%", top: "18%" }}>0x8f3c…a91d</span>
        <span style={{ right: "4%", top: "30%" }}>euint64</span>
        <span style={{ left: "14%", bottom: "16%" }}>FHE.gt</span>
        <span style={{ right: "12%", bottom: "8%" }}>b3 = sealed</span>
      </div>
    </div>
  );
}
