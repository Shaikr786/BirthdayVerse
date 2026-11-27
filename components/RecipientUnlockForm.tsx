"use client";

import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { LockKeyhole, Heart, Sparkles, ArrowRight, Sun } from "lucide-react";
import { unlockBirthdayExperience } from "@/app/actions";

export default function RecipientUnlockForm({ slug }: { slug: string }) {
  const router = useRouter();
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [lightsOn, setLightsOn] = useState(false);
  const [letterOpened, setLetterOpened] = useState(false);
  const chimeContext = useRef<AudioContext | null>(null);

  // A gentle, original music-box flourish for the two opening interactions.
  // It is scheduled directly in the click gesture so browser audio policies allow it.
  function playOpeningChime() {
    try {
      const AudioContextClass = window.AudioContext || (window as Window & { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!AudioContextClass) return;
      const context = chimeContext.current ?? new AudioContextClass();
      chimeContext.current = context;
      if (context.state === "suspended") void context.resume();
      const now = context.currentTime;
      [659.25, 783.99, 987.77, 1318.51].forEach((frequency, index) => {
        const start = now + index * 0.085;
        const oscillator = context.createOscillator();
        const gain = context.createGain();
        oscillator.type = "sine";
        oscillator.frequency.setValueAtTime(frequency, start);
        gain.gain.setValueAtTime(0.0001, start);
        gain.gain.exponentialRampToValueAtTime(0.045 - index * 0.006, start + 0.012);
        gain.gain.exponentialRampToValueAtTime(0.0001, start + 0.48);
        oscillator.connect(gain);
        gain.connect(context.destination);
        oscillator.start(start);
        oscillator.stop(start + 0.5);
      });
    } catch { /* Opening audio is decorative and must never block access. */ }
  }

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    setBusy(true); setError("");
    const result = await unlockBirthdayExperience(slug, password);
    setBusy(false);
    if (!result.ok) { setError(result.error || "That code could not unlock this birthday world."); return; }
    setPassword("");
    router.refresh();
  }

  if (!letterOpened) return <main className={`recipient-prelude ${lightsOn ? "lights-on" : "lights-off"}`}>
    <div className="prelude-stars" aria-hidden="true">{Array.from({length:22},(_,i)=><i key={i} style={{"--star-index":i,"--star-left":`${(i*47+9)%97}%`,"--star-top":`${(i*31+5)%88}%`,"--star-size":`${8+(i%3)*5}px`} as React.CSSProperties}>✦</i>)}</div>
    <div className="prelude-light-rays" aria-hidden="true"><i/><i/><i/></div>
    {!lightsOn ? <section className="prelude-whisper" aria-live="polite">
      <span className="prelude-kicker">A LITTLE SURPRISE IS WAITING</span>
      <p>Shhh...</p>
      <h1>The room is waiting<br/>for you.</h1>
      <span className="prelude-subtitle">Someone left the lights off on purpose.</span>
      <button type="button" className="prelude-light-button" onClick={()=>{playOpeningChime();setLightsOn(true)}}><Sun size={17}/> Turn on the lights <Sparkles size={15}/></button>
    </section> : <section className="prelude-gift-scene" aria-live="polite">
      <span className="prelude-kicker">A LITTLE SOMETHING, JUST FOR YOU</span>
      <h1>There&apos;s something <em>for you.</em></h1>
      <p className="prelude-recipient-note">A tiny surprise, wrapped with a whole lot of love ♡</p>
      <div className="prelude-gift-table">
        <span className="prelude-plush prelude-bear" aria-hidden="true">🧸</span>
        <span className="prelude-plush prelude-bunny" aria-hidden="true">🐰</span>
        <div className="prelude-letter-card"><small>A LITTLE NOTE</small><strong>For someone<br/>wonderful</strong><span>♡　✦　♡</span></div>
        <button type="button" className="prelude-envelope" onClick={()=>{playOpeningChime();setLetterOpened(true)}} aria-label="Open the birthday envelope and continue to the private unlock page">
          <span className="prelude-envelope-flap"/><span className="prelude-envelope-seal">♡</span><span className="prelude-envelope-ribbon">A surprise inside</span>
          <span className="prelude-envelope-hint">OPEN YOUR LETTER <ArrowRight size={14}/></span>
        </button>
      </div>
      <p className="prelude-footer">Take a breath. This little world was made for you.</p>
    </section>}
    <span className="prelude-made-with">MADE WITH LOVE ♡</span>
  </main>;

  return <main className="universe min-h-screen grid place-items-center px-5 py-12">
    <form onSubmit={submit} className="mx-auto w-full max-w-md rounded-[2rem] border border-rose-100/20 bg-[#24142b]/80 p-8 text-center shadow-2xl backdrop-blur-xl">
      <div className="mx-auto mb-5 grid h-16 w-16 place-items-center rounded-full border border-rose-100/25 bg-rose-200/10 text-rose-100"><Heart size={26} fill="currentColor"/></div>
      <p className="eyebrow">A LITTLE WORLD, JUST FOR YOU</p>
      <h1 className="mt-3 text-3xl text-rose-50">A surprise is waiting.</h1>
      <p className="mt-3 text-sm leading-6 text-rose-100/65">This birthday world is private. Enter the personal password shared with you to open it.</p>
      <label className="mt-7 block text-left text-xs tracking-[.16em] text-rose-100/70">YOUR PRIVATE ACCESS PASSWORD
        <input value={password} onChange={event => setPassword(event.target.value)} type="password" autoComplete="current-password" required minLength={1} maxLength={128} className="mt-2 w-full rounded-xl border border-rose-100/20 bg-black/25 px-4 py-3 text-base tracking-normal text-white outline-none focus:border-rose-200" placeholder="Enter your password"/>
      </label>
      {error && <p role="alert" className="mt-3 text-sm text-rose-200">{error}</p>}
      <button disabled={busy || !password} className="magical-cta mt-6 w-full justify-center disabled:opacity-50"><LockKeyhole size={15}/>{busy ? "CHECKING YOUR ACCESS…" : "UNLOCK MY BIRTHDAY WORLD"}<Sparkles size={14}/></button>
      <p className="mt-5 text-xs text-rose-100/40">Made with love. Shared with one special person.</p>
      <button type="button" onClick={()=>{playOpeningChime();setLetterOpened(false)}} className="mt-4 text-xs text-rose-100/65 underline decoration-rose-200/35 underline-offset-4 hover:text-rose-50">Back to your little letter</button>
    </form>
  </main>;
}
