"use client";

import { useEffect, useRef, useState } from "react";

type Trail = { id: number; x: number; y: number; glyph: string; size: number; rotation: number };
const trailGlyphs = ["♡", "♥", "✧", "✦", "⋆"];

export default function MagicEffects() {
  const [trails, setTrails] = useState<Trail[]>([]);
  const [bursts, setBursts] = useState<Trail[]>([]);
  const wandRef = useRef<HTMLDivElement>(null);
  const lastTrail = useRef(0);
  const nextId = useRef(0);

  useEffect(() => {
    let trailTimer: ReturnType<typeof setTimeout> | undefined;
    let burstTimer: ReturnType<typeof setTimeout> | undefined;

    const onMove = (event: PointerEvent) => {
      if (event.pointerType === "touch") return;
      // The rotated SVG star point sits near (57,10) in the 76px canvas.
      // Anchor that point to the pointer; the native cursor remains available for precise clicks.
      if (wandRef.current) {
        wandRef.current.style.transform = `translate3d(${event.clientX - 57}px, ${event.clientY - 10}px, 0)`;
      }
      const now = performance.now();
      if (now - lastTrail.current > 38) {
        lastTrail.current = now;
        const item: Trail = {
          id: ++nextId.current,
          x: event.clientX + (Math.random() - .5) * 9,
          y: event.clientY + (Math.random() - .5) * 9,
          glyph: trailGlyphs[Math.floor(Math.random() * trailGlyphs.length)],
          size: 10 + Math.random() * 12,
          rotation: (Math.random() - .5) * 45
        };
        setTrails(current => [...current.slice(-30), item]);
        if (trailTimer) clearTimeout(trailTimer);
        trailTimer = setTimeout(() => setTrails([]), 950);
      }
    };

    const onClick = (event: MouseEvent) => {
      const items: Trail[] = Array.from({ length: 11 }, () => ({
        id: ++nextId.current,
        x: event.clientX + (Math.random() - .5) * 70,
        y: event.clientY + (Math.random() - .5) * 55,
        glyph: ["♥", "♡", "✦", "✧", "✨"][Math.floor(Math.random() * 5)],
        size: 13 + Math.random() * 18,
        rotation: (Math.random() - .5) * 80
      }));
      setBursts(current => [...current, ...items].slice(-44));
      if (burstTimer) clearTimeout(burstTimer);
      burstTimer = setTimeout(() => setBursts([]), 1100);
    };

    window.addEventListener("pointermove", onMove, { passive: true });
    window.addEventListener("click", onClick);
    return () => {
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("click", onClick);
      if (trailTimer) clearTimeout(trailTimer);
      if (burstTimer) clearTimeout(burstTimer);
    };
  }, []);

  return (
    <>
      <div ref={wandRef} className="wand-cursor" aria-hidden="true">
        <svg viewBox="0 0 76 76" width="76" height="76">
          <defs>
            <linearGradient id="wandGold" x1="0" y1="1" x2="1" y2="0"><stop offset="0" stopColor="var(--wand-deep, #b87935)"/><stop offset=".48" stopColor="var(--wand-light, #fff0b8)"/><stop offset="1" stopColor="var(--wand-primary, #d69a4d)"/></linearGradient>
            <filter id="wandGlow"><feGaussianBlur stdDeviation="3" result="blur"/><feMerge><feMergeNode in="blur"/><feMergeNode in="SourceGraphic"/></feMerge></filter>
          </defs>
          <g transform="rotate(34 38 38)" filter="url(#wandGlow)">
            <path d="M35 20 L42 20 L42 65 Q38.5 70 35 65 Z" fill="url(#wandGold)" stroke="var(--wand-light, #fff0c5)" strokeWidth="1.2"/>
            <path d="M36.5 25 L40.5 25 L40.5 62" fill="none" stroke="var(--wand-light, #fff8dc)" strokeWidth="1" opacity=".8"/>
            <path d="M38.5 4 L41 12 L49 14 L41 17 L38.5 25 L36 17 L28 14 L36 12 Z" fill="var(--wand-light, #fff4c7)" stroke="var(--wand-primary, #ffca79)" strokeWidth="1"/>
            <circle cx="52" cy="8" r="2.3" fill="var(--wand-accent, #ffb5d1)"/><path d="M20 27 L21.5 32 L26 33.5 L21.5 35 L20 40 L18.5 35 L14 33.5 L18.5 32 Z" fill="var(--wand-light, #ffe5a6)"/>
          </g>
        </svg>
      </div>
      <div className="cursor-trail" aria-hidden="true">
        {trails.map(item => <span key={item.id} className="trail-symbol" style={{ left: item.x, top: item.y, fontSize: item.size, transform: `rotate(${item.rotation}deg)` }}>{item.glyph}</span>)}
        {bursts.map(item => <span key={item.id} className="burst-symbol" style={{ left: item.x, top: item.y, fontSize: item.size, transform: `rotate(${item.rotation}deg)` }}>{item.glyph}</span>)}
      </div>
    </>
  );
}
