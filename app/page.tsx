"use client";

import Link from "next/link";
import { useState } from "react";
import { Heart, Sparkles, WandSparkles } from "lucide-react";

export default function HomePage() {
  const [opened, setOpened] = useState(false);
  const [wishRevealed, setWishRevealed] = useState(false);

  return (
    <main className="universe">
      <nav className="universe-nav">
        <Link href="/" className="universe-logo">♡ BIRTHDAYVERSE</Link>
        <Link href="/dashboard" className="nav-link">CREATOR&apos;S REALM ↗</Link>
      </nav>

      <span className="floating-heart h1">♡</span>
      <span className="floating-heart h2">✧</span>
      <span className="floating-heart h3">♥</span>
      <span className="floating-heart h4">♡</span>

      <section className="universe-center">
        <div className="moon-orbit" aria-hidden="true"/>
        <p className="eyebrow">A universe made of memories & magic</p>
        <h1 className="universe-title">Some people deserve <span>a little universe.</span></h1>
        <p className="universe-subtitle">Not just a birthday wish. A secret world filled with favourite songs, treasured moments, heartfelt words and surprises waiting to be discovered.</p>

        <div className={`envelope-stage ${opened ? "envelope-open" : ""}`}>
          <div className="envelope-halo"/>
          <button className="envelope-button" aria-label={opened ? "Birthday envelope opened" : "Open the magical birthday envelope"} onClick={() => setOpened(true)}>
            <span className="envelope-flap"/>
            <span className="envelope-seal">♡</span>
          </button>
        </div>

        {!opened ? (
          <>
            <p className="envelope-hint">A little secret is waiting inside</p>
            <button className="magical-cta" onClick={() => setOpened(true)}><WandSparkles size={16}/> UNSEAL THE MAGIC</button>
          </>
        ) : (
          <div className="opening-message" role="status">
            {wishRevealed ? "May every beautiful memory find its way back to you, and may this year bring a thousand new reasons to smile. ♥" : "A whole little universe has been gathered just for you."}
            <small>{wishRevealed ? "A wish, wrapped in stardust." : "The memories are yours. The magic is just beginning."}</small>
            <button className="magical-cta" onClick={() => setWishRevealed(value => !value)}><Sparkles size={16}/>{wishRevealed ? "REVISIT THE MAGIC" : "REVEAL A LITTLE WISH"}</button>
          </div>
        )}

        <div className="mt-12 flex items-center gap-2 text-[10px] tracking-[.28em] text-rose-100/45"><Heart size={12} fill="currentColor"/> MADE WITH LOVE, ONE MEMORY AT A TIME</div>
      </section>
    </main>
  );
}
