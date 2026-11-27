"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { ArrowLeft, ArrowRight, BookHeart, ChevronDown, Heart, Sparkles, Music2, Stars, Play, Pause, SkipBack, SkipForward, Volume2, VolumeX, Camera, Palette } from "lucide-react";
import RecipientFeedback from "@/components/RecipientFeedback";

type Memory = { id: string; title: string; description: string | null; happenedAt: string | null };
type Letter = { id: string; title: string; body: string; revealAt: string | null };
type Song = { id: string; title: string; artist: string | null; sourceUrl: string; resourceUrl: string; isEntrance: boolean };
type Media = { id:string; type:"IMAGE"|"VIDEO"; url:string; resourceUrl:string; caption:string|null };
type Chapter = { id: string; title: string; description: string };
type Props = {
  experience: { id: string; slug: string; title: string; theme: string; status: string };
  recipientName: string;
  welcomeMessage: string;
  balloonMessages: string[];
  memories: Memory[];
  letters: Letter[];
  songs: Song[];
  media: Media[];
  chapters: Chapter[];
  musicClips: Record<string, { start?: number; end?: number }>;
  creatorPreview: boolean;
  studioUrl: string;
};

export default function RecipientJourney(props: Props) {
  const { recipientName, welcomeMessage, balloonMessages, memories, letters, songs, media, chapters, musicClips, creatorPreview, studioUrl } = props;
  // Start with the interactive birthday cake, following the reference journey.
  // The remaining chapters continue in order without an extra intro/gift gate.
  const pages = useMemo(() => {
    const defaults = [
      { id: "celebration", title: "Make a Wish" },
      { id: "grand-entrance", title: "Birthday Message" },
      { id: "balloon-surprises", title: "Balloon Surprises" },
      { id: "memory-museum", title: "Your Memories" },
      { id: "letters", title: "A Letter for You" },
      { id: "personal-games", title: "A Little Game" },
      { id: "final-surprise", title: "One Last Surprise" }
    ];
    const configured = chapters.length ? chapters.map(chapter => ({ id: chapter.id, title: chapter.title })) : defaults;
    const cake = configured.find(chapter => chapter.id === "celebration") ?? defaults[0];
    const ending = configured.find(chapter => chapter.id === "final-surprise") ?? defaults[6];
    const middle = configured.filter(chapter => chapter.id !== "celebration" && chapter.id !== "final-surprise");
    return [cake, ...middle, ending];
  }, [chapters]);
  const [entryStep, setEntryStep] = useState<"intro" | "question" | "wrapping" | "letter" | "gift" | "journey">("journey");
  const [noCount, setNoCount] = useState(0);
  const [noMessageOpen, setNoMessageOpen] = useState(false);
  const [noOffset, setNoOffset] = useState({ x: 0, y: 0 });
  const [giftOpened, setGiftOpened] = useState(false);
  const [memoryTextIndex, setMemoryTextIndex] = useState(0);
  const [duration, setDuration] = useState(0);
  const [page, setPage] = useState(0);
  const [openedLetters, setOpenedLetters] = useState<string[]>([]);
  const [completedLetters, setCompletedLetters] = useState<string[]>([]);
  const [poppedBalloons, setPoppedBalloons] = useState<string[]>([]);
  const [burstingBalloons, setBurstingBalloons] = useState<string[]>([]);
  const [selectedBalloon, setSelectedBalloon] = useState<number | null>(null);
  const [selectedMedia, setSelectedMedia] = useState<string|null>(null);
  const [openedMediaIds, setOpenedMediaIds] = useState<string[]>([]);
  const [failedMediaIds, setFailedMediaIds] = useState<string[]>([]);
  const [revealedMemory, setRevealedMemory] = useState<string | null>(null);
  const [selectedGameMemory, setSelectedGameMemory] = useState<Memory | null>(null);
  const [viewedGameMemoryIds, setViewedGameMemoryIds] = useState<string[]>([]);
  const [pageMessage, setPageMessage] = useState("");
  const [wishMade, setWishMade] = useState(false);
  const [candleOut, setCandleOut] = useState(false);
  const [finalRevealed, setFinalRevealed] = useState(false);
  const [finalGiftOpened, setFinalGiftOpened] = useState(false);
  const [songIndex, setSongIndex] = useState(() => Math.max(0, songs.findIndex(song => song.isEntrance)));
  const autoPlayAfterSongChange = useRef(false);
  const autoPlayAttempted = useRef(false);
  const [playing, setPlaying] = useState(false);
  const [musicOpen, setMusicOpen] = useState(false);
  const musicLauncherRef = useRef<HTMLButtonElement | null>(null);
  const musicPlayerRef = useRef<HTMLElement | null>(null);
  const [activeTheme, setActiveTheme] = useState(props.experience.theme);
  const [noteUntied, setNoteUntied] = useState(false);
  const [sparkleBurst, setSparkleBurst] = useState(0);
  const userPausedMusic = useRef(false);
  const firstGestureHandled = useRef(false);
  const touchStartX = useRef<number | null>(null);
  const pointerStartX = useRef<number | null>(null);
  const [playerMessage, setPlayerMessage] = useState("");
  const [muted, setMuted] = useState(false);
  const [volume, setVolume] = useState(0.68);
  const [progress, setProgress] = useState(0);
  const audioRef = useRef<HTMLAudioElement>(null);
  const uiSoundContext = useRef<AudioContext | null>(null);
  const currentSong = songs[songIndex];
  const introLetter = letters.find(letter => !letter.revealAt || new Date(letter.revealAt).getTime() <= Date.now());
  const selectedMediaItem = selectedMedia ? media.find(item => item.id === selectedMedia) ?? null : null;
  const selectedMediaCollection = selectedMediaItem ? media.filter(item => item.type === selectedMediaItem.type) : [];
  const selectedMediaPosition = selectedMediaItem ? selectedMediaCollection.findIndex(item => item.id === selectedMediaItem.id) : -1;
  const openMediaAt = (item: Media) => { setOpenedMediaIds(old => old.includes(item.id) ? old : [...old, item.id]); setSelectedMedia(item.id); };
  const recipientThemes = ["cinematic", "rose-garden", "starlight", "lavender-dream", "aurora", "golden-hour"];
  const cycleTheme = () => setActiveTheme(current => recipientThemes[(recipientThemes.indexOf(current) + 1) % recipientThemes.length]);
  const triggerSparkleBurst = () => setSparkleBurst(value => value + 1);
  const closeLetter = (letterId: string) => {
    setOpenedLetters(old => old.filter(id => id !== letterId));
    setCompletedLetters(old => old.includes(letterId) ? old : [...old, letterId]);
  };
  const clip = currentSong ? musicClips[currentSong.id] : undefined;
  const clipStart = Math.max(0, clip?.start ?? 0);
  const clipEnd = clip?.end && clip.end > clipStart ? clip.end : undefined;

  const go = useCallback((direction: number) => {
    const transitionMessages = direction > 0
      ? ["A little more magic is waiting… ✨", "One more memory, one more smile ♡", "Your story has another lovely page ✿", "A tiny surprise, just for you ✧", "Keep going, the sweetest bits are ahead ♡"]
      : ["Let’s revisit this little moment ♡", "Some memories deserve another look ✨", "Back to a page filled with love ✿"];
    setPage(value => Math.max(0, Math.min(pages.length - 1, value + direction)));
    setPageMessage(transitionMessages[Math.floor(Math.random() * transitionMessages.length)]);
  }, [pages.length]);

  useEffect(() => {
    if (!pageMessage) return;
    const timer = window.setTimeout(() => setPageMessage(""), 2100);
    return () => window.clearTimeout(timer);
  }, [pageMessage]);


  useEffect(() => {
    if (!musicOpen) return;
    const closeOnOutsidePointer = (event: PointerEvent) => {
      const target = event.target as Node | null;
      if (!target) return;
      if (musicLauncherRef.current?.contains(target) || musicPlayerRef.current?.contains(target)) return;
      setMusicOpen(false);
    };
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") setMusicOpen(false);
    };
    document.addEventListener("pointerdown", closeOnOutsidePointer);
    document.addEventListener("keydown", closeOnEscape);
    return () => {
      document.removeEventListener("pointerdown", closeOnOutsidePointer);
      document.removeEventListener("keydown", closeOnEscape);
    };
  }, [musicOpen]);


  const extinguish = useCallback(() => {
    setCandleOut(true);
    setSparkleBurst(value => value + 1);
  }, []);

  useEffect(() => {
    if (entryStep !== "wrapping") return;
    const timer = window.setTimeout(() => setEntryStep("letter"), 2800);
    return () => window.clearTimeout(timer);
  }, [entryStep]);
  useEffect(() => {
    if (!finalGiftOpened) return;
    const timer = window.setTimeout(() => setFinalRevealed(true), 850);
    return () => window.clearTimeout(timer);
  }, [finalGiftOpened]);
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (entryStep !== "journey") return;
      if (event.key === "Escape") {
        setSelectedMedia(null);
        setSelectedGameMemory(null);
        setNoMessageOpen(false);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [entryStep, go]);

  useEffect(() => {
    const audio = audioRef.current;
    if (!audio || !currentSong) return;
    audio.pause();
    setPlaying(false);
    setProgress(clipStart);

    const seekToClip = () => {
      try { audio.currentTime = clipStart; } catch { /* The browser may not be ready to seek yet. */ }
      if (autoPlayAfterSongChange.current) {
        autoPlayAfterSongChange.current = false;
        audio.play().catch(() => {
          setPlaying(false);
          setPlayerMessage("Tap the music button to continue the birthday soundtrack.");
        });
      }
    };

    audio.addEventListener("loadedmetadata", seekToClip);
    audio.src = currentSong.sourceUrl;
    audio.load();
    if (audio.readyState >= 1) seekToClip();
    return () => audio.removeEventListener("loadedmetadata", seekToClip);
  }, [songIndex, currentSong?.sourceUrl, clipStart]);

  // Try autoplay once on arrival. Browsers may block sound until the first tap;
  // the cake's "Make a wish" action also starts the entrance song from a gesture.
  useEffect(() => {
    if (entryStep !== "journey" || !currentSong || autoPlayAttempted.current) return;
    autoPlayAttempted.current = true;
    const audio = audioRef.current;
    if (!audio) return;
    audio.play().catch(() => {
      setPlayerMessage("Your birthday soundtrack is ready. Tap the music button or make a wish to start it.");
    });
  }, [entryStep, currentSong]);

  useEffect(() => {
    if (audioRef.current) audioRef.current.volume = muted ? 0 : volume;
  }, [volume, muted]);
  useEffect(() => {
    if (!playerMessage) return;
    const timer = window.setTimeout(() => setPlayerMessage(""), 6500);
    return () => window.clearTimeout(timer);
  }, [playerMessage]);

  const playPause = () => {
    const audio = audioRef.current;
    if (!audio || !currentSong) return;
    setPlayerMessage("");
    if (playing || !audio.paused) {
      userPausedMusic.current = true;
      audio.pause();
      setPlaying(false);
      return;
    }
    userPausedMusic.current = false;

    // Call play() immediately from the click handler. Waiting for metadata first
    // can lose the browser's user-activation permission and block valid playback.
    if (audio.readyState >= 1 && (audio.ended || audio.currentTime < clipStart || (clipEnd && audio.currentTime >= clipEnd))) {
      audio.currentTime = clipStart;
    }
    audio.play().then(() => setPlaying(true)).catch(() => {
      setPlaying(false);
      setPlayerMessage("This audio source could not be played. Please use a direct, publicly accessible MP3, M4A, WAV or OGG file URL.");
    });
  };

  const onAudioTime = () => {
    const audio = audioRef.current;
    if (!audio) return;
    setProgress(audio.currentTime);
    if (clipEnd && audio.currentTime >= clipEnd) {
      audio.pause();
      if (songs.length > 1) changeSong(1, true);
      else { audio.currentTime = clipStart; setProgress(clipStart); setPlaying(false); }
    }
  };

  const changeSong = (direction: number, shouldAutoplay = false) => {
    if (!songs.length) return;
    const next = (songIndex + direction + songs.length) % songs.length;
    autoPlayAfterSongChange.current = shouldAutoplay;
    if (shouldAutoplay) userPausedMusic.current = false;
    setSongIndex(next);
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current.currentTime = 0;
    }
  };
  const seekAudio = (value: number) => {
    if (!audioRef.current || !Number.isFinite(value)) return;
    audioRef.current.currentTime = value;
    setProgress(value);
  };



  const activeId = pages[page]?.id;
  const balloonCount = balloonMessages.length || 4;
  const allBalloonsOpened = poppedBalloons.length >= balloonCount;
  const unlockedLetters = letters.filter(letter => !letter.revealAt || new Date(letter.revealAt).getTime() <= Date.now());
  const hasCompletedLetter = unlockedLetters.some(letter => completedLetters.includes(letter.id));
  const canAdvance = activeId === "celebration" ? candleOut : activeId === "balloon-surprises" ? allBalloonsOpened : activeId === "memory-museum" ? true : activeId === "letters" ? hasCompletedLetter : activeId === "personal-games" ? memories.slice(0, 6).every(memory => viewedGameMemoryIds.includes(memory.id)) : activeId !== "final-surprise";
  const allMediaOpened = media.length === 0 || media.every(item => openedMediaIds.includes(item.id));
  const gameKeepsakeCount = Math.min(memories.length, 6);
  const allKeepsakesViewed = gameKeepsakeCount === 0 || memories.slice(0, 6).every(memory => viewedGameMemoryIds.includes(memory.id));
  const nextSurpriseLabel = activeId === "balloon-surprises"
    ? allBalloonsOpened ? "Every little wish is open · onward, sweet soul ♡" : `OPEN ALL ${balloonCount} BALLOONS`
    : activeId === "celebration" ? "Your wish has been sent · continue ♡"
    : activeId === "memory-museum" ? "Your memories are waiting · continue ♡"
    : activeId === "letters" ? hasCompletedLetter ? "Your letter is tucked away · continue ♡" : "Open and fold back one letter to continue ♡"
    : activeId === "personal-games" ? allKeepsakesViewed ? "Every keepsake has shared its story · onward ♡" : "A few keepsakes are waiting to be found ♡"
    : "A little more magic is waiting · continue ♡";

  // Create the audio context and schedule the sound synchronously in the click
  // gesture. Do not await resume() before scheduling: that can lose activation in
  // some browsers and make the click sound silently fail.
  const playUiClick = () => {
    try {
      const AudioContextClass = window.AudioContext || (window as Window & { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!AudioContextClass) return;
      const context = uiSoundContext.current ?? new AudioContextClass();
      uiSoundContext.current = context;
      if (context.state === "suspended") void context.resume();
      const now = context.currentTime;
      const pluck = (frequency: number, start: number, duration: number, volume: number, type: OscillatorType) => {
        const oscillator = context.createOscillator();
        const gain = context.createGain();
        const toneFilter = context.createBiquadFilter();
        toneFilter.type = "lowpass";
        toneFilter.frequency.setValueAtTime(3600, now + start);
        oscillator.type = type;
        oscillator.frequency.setValueAtTime(frequency, now + start);
        gain.gain.setValueAtTime(0.0001, now + start);
        gain.gain.exponentialRampToValueAtTime(volume, now + start + .006);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + start + duration);
        oscillator.connect(toneFilter);
        toneFilter.connect(gain);
        gain.connect(context.destination);
        oscillator.start(now + start);
        oscillator.stop(now + start + duration + .015);
      };
      // A soft music-box flourish: four ascending plucked notes with a tiny bell overtone.
      const melody = [587.33, 739.99, 880, 1174.66];
      melody.forEach((frequency, index) => {
        const at = index * .075;
        pluck(frequency, at, .34 + index * .025, .038 - index * .004, "triangle");
        pluck(frequency * 2, at + .012, .22, .008, "sine");
      });
    } catch { /* Decorative audio must never interrupt navigation. */ }
  };

  const escapeHtml = (value: string) => { const entities: Record<string, string> = { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }; return value.replace(/[&<>"']/g, char => entities[char]); };
  const downloadMemoryBook = () => {
    const pdfPalettes: Record<string, { plum: string; rose: string; pink: string; gold: string; ink: string; muted: string; paper: string }> = {
      cinematic: { plum: "#43213f", rose: "#c66f98", pink: "#f6d6e4", gold: "#e4bd78", ink: "#51354c", muted: "#8d7186", paper: "#fff9fc" },
      "rose-garden": { plum: "#59263f", rose: "#d47c9d", pink: "#f9dce7", gold: "#d9a86f", ink: "#653e50", muted: "#9a7183", paper: "#fff8fa" },
      starlight: { plum: "#302d62", rose: "#8e8bd1", pink: "#e3e2fa", gold: "#c9c8f0", ink: "#45436d", muted: "#77759a", paper: "#f9f9ff" },
      "lavender-dream": { plum: "#4a3265", rose: "#ad8bd0", pink: "#eee2fa", gold: "#d7c1f0", ink: "#58476d", muted: "#8d7ba2", paper: "#fcf9ff" },
      aurora: { plum: "#174d55", rose: "#54a99c", pink: "#d8f1eb", gold: "#b8d9bd", ink: "#315b59", muted: "#6d9290", paper: "#f6fffc" },
      "golden-hour": { plum: "#70432d", rose: "#c88762", pink: "#f8e3d3", gold: "#d9a94f", ink: "#6c5141", muted: "#9a7b65", paper: "#fffaf3" }
    };
    const pdfPalette = pdfPalettes[activeTheme] || pdfPalettes.cinematic;
    const section = (title: string, body: string, subtitle = "") => body.trim() ? `<section class="book-section"><div class="section-heading"><div>✦ A LITTLE COLLECTION</div><h2>${title}</h2>${subtitle ? `<p>${subtitle}</p>` : ""}</div>${body}</section>` : "";
    const revealedMedia = media.filter(item => openedMediaIds.includes(item.id));
    const revealedLetters = letters.filter(item => (!item.revealAt || new Date(item.revealAt).getTime() <= Date.now()) && openedLetters.includes(item.id));
    const pdfBalloonMessages = balloonMessages.length ? balloonMessages : ["You make ordinary days feel brighter.", "Your kindness leaves a little sparkle everywhere.", "May this year bring you the happiness you give others.", "Never forget how deeply loved you are."];
    const revealedWishes = pdfBalloonMessages.filter((_, index) => poppedBalloons.includes(String(index)));
    const revealedMemories = memories.filter(item => viewedGameMemoryIds.includes(item.id));
    const mediaItems = revealedMedia.map((item,index) => `<article class="media-entry"><div class="media-image">${item.type === "IMAGE" ? `<img src="${escapeHtml(item.url)}" alt="${escapeHtml(item.caption || "Birthday memory")}" onerror="this.replaceWith(document.createTextNode('♡ Memory preview unavailable'))"/>` : `<div class="video-placeholder">▶<small>VIDEO MEMORY</small></div>`}</div><div><span class="side-label">MEMORY ${String(index+1).padStart(2,"0")}</span><h3>${escapeHtml(item.caption || "A moment worth keeping close.")}</h3><a class="resource-link" href="${escapeHtml(new URL(item.resourceUrl, window.location.origin).toString())}" target="_blank" rel="noopener">${item.type === "VIDEO" ? "▶ Watch this video memory" : "♡ Open original photograph"}</a></div></article>`).join("");
    const memoryItems = revealedMemories.map((item,index) => `<article class="memory-entry"><span class="side-label">MOMENT ${String(index+1).padStart(2,"0")}</span><h3>${escapeHtml(item.title)}</h3><p>${escapeHtml(item.description || "A little moment worth keeping forever.")}</p>${item.happenedAt ? `<small>${escapeHtml(new Date(item.happenedAt).toLocaleDateString())}</small>` : ""}</article>`).join("");
    const wishItems = revealedWishes.map((item,index) => `<article class="memory-entry"><span class="side-label">WISH ${String(index+1).padStart(2,"0")}</span><p>${escapeHtml(item)}</p></article>`).join("");
    const letterItems = revealedLetters.map(item => `<article class="memory-entry letter-entry"><span class="side-label">A LETTER, OPENED WITH LOVE</span><h3>${escapeHtml(item.title)}</h3><p>${escapeHtml(item.body)}</p></article>`).join("");
    const songItems = songs.map(item => `<article class="song-entry"><span>♫</span><div><h3>${escapeHtml(item.title)}</h3><p>${escapeHtml(item.artist || "A song picked for you")}</p><a class="resource-link" href="${escapeHtml(new URL(item.resourceUrl, window.location.origin).toString())}" target="_blank" rel="noopener">▶ Listen to this song</a></div>${item.isEntrance ? `<small>ENTRANCE SONG</small>` : ""}</article>`).join("");
    const html = `<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${escapeHtml(recipientName)} · Birthday Memory Book</title><style>
      :root{--plum:${pdfPalette.plum};--rose:${pdfPalette.rose};--pink:${pdfPalette.pink};--gold:${pdfPalette.gold};--ink:${pdfPalette.ink};--muted:${pdfPalette.muted};--paper:${pdfPalette.paper}}*{box-sizing:border-box}body{margin:0;padding:28px;color:var(--ink);font:14px/1.65 Georgia,serif;background:radial-gradient(circle at 8% 0%,#ffe9f1,transparent 32%),radial-gradient(circle at 95% 10%,#fff0d9,transparent 28%),var(--paper)}.book{max-width:920px;margin:0 auto}.cover{position:relative;overflow:hidden;padding:60px 34px;text-align:center;border:1px solid #e8b9cf;border-radius:30px;background:linear-gradient(135deg,#fff0f6,#f6dbe8 55%,#fff0d9);box-shadow:0 18px 55px #6c31501c}.cover:before,.cover:after{content:'✦　♡　✧　♡　✦';display:block;color:#c17c9b;letter-spacing:.45em}.cover h1{margin:20px auto 12px;max-width:650px;color:var(--plum);font-size:38px;line-height:1.15}.cover p{color:#89677e}.cover .eyebrow,.side-label,.section-heading>span,.spread-number{font:9px Arial,sans-serif;letter-spacing:.2em;color:#a36a89}.book-section{margin:34px 0 0;padding:26px;border:1px solid #edd5e0;border-radius:22px;background:rgba(255,255,255,.78);box-shadow:0 10px 32px #6c31500c;break-inside:auto}.section-heading{text-align:center;margin-bottom:20px}.section-heading h2{margin:5px 0;color:var(--plum);font:30px Georgia,serif}.section-heading p{margin:0;color:var(--muted);font-size:12px}.reveal-spread{position:relative;display:grid;grid-template-columns:1fr 42px 1fr;gap:12px;align-items:stretch;margin:14px 0;padding:14px;border:1px solid #edd2df;border-radius:17px;background:linear-gradient(110deg,#fff5f8,#fffdf8);break-inside:avoid}.spread-number{position:absolute;top:6px;right:13px;font-size:7px}.spread-side{min-height:150px;padding:22px 16px 16px;border-radius:12px}.spread-side.before{background:linear-gradient(145deg,#f4e6ef,#ead8e8);text-align:center}.spread-side.after{background:linear-gradient(145deg,#fff1e5,#f9dce8)}.spread-side h3{margin:9px 0;color:var(--plum);font:italic 18px Georgia,serif}.spread-side p{margin:0;color:#654c60;white-space:pre-wrap}.side-label{display:block;font-size:8px}.spread-connector{display:grid;place-items:center;color:#c28a9e;font-size:23px}.closed-balloon,.envelope-preview,.keepsake-preview{display:flex;min-height:78px;align-items:center;justify-content:center;flex-direction:column;gap:6px;color:#c06d98;font-size:34px}.closed-balloon small,.envelope-preview small,.keepsake-preview small{font:8px Arial,sans-serif;letter-spacing:.14em}.media-entry{display:grid;grid-template-columns:minmax(0,1.1fr) minmax(0,1fr);gap:20px;align-items:center;padding:14px 0;border-bottom:1px solid #f0dce5;break-inside:avoid}.media-image{display:grid;place-items:center;min-height:130px;padding:8px;border-radius:14px;background:linear-gradient(145deg,#f7e2ec,#f8eee3)}.media-image img{display:block;max-width:100%;max-height:280px;object-fit:contain;border-radius:9px}.video-placeholder{display:grid;place-items:center;gap:7px;color:#a65e83;font-size:28px}.video-placeholder small{font:8px Arial,sans-serif}.media-entry h3,.memory-entry h3,.song-entry h3{margin:6px 0;color:var(--plum);font:italic 18px Georgia,serif}.media-entry p,.memory-entry p,.song-entry p{margin:0;color:#71566a}.media-entry a{color:#9c5379}.memory-entry{padding:14px 0;border-bottom:1px solid #f0dce5;break-inside:avoid}.memory-entry small{color:var(--muted)}.song-entry{display:flex;align-items:center;gap:14px;padding:12px 0;border-bottom:1px solid #f0dce5;break-inside:avoid}.song-entry>span{color:#bd7197;font-size:24px}.song-entry>div{flex:1}.song-entry h3{margin:0}.song-entry>small{font:8px Arial,sans-serif;letter-spacing:.12em;color:#a36a89}.resource-link{display:inline-block;margin-top:7px;color:#9c5379;font:11px Arial,sans-serif;text-decoration:underline;text-underline-offset:3px}.empty{text-align:center;padding:28px;color:var(--muted);background:#fff5f8;border-radius:14px}.footer{text-align:center;padding:36px 10px;color:#a17b91;font:10px Arial,sans-serif;letter-spacing:.14em}.footer b{display:block;margin-bottom:8px;color:#c17b9b;font:22px Georgia,serif}@page{size:A4;margin:13mm}@media(max-width:640px){body{padding:12px}.book-section{padding:16px}.reveal-spread{grid-template-columns:1fr;gap:4px}.spread-connector{transform:rotate(90deg)}.media-entry{grid-template-columns:1fr}.cover{padding:38px 18px}.cover h1{font-size:30px}}@media print{*{-webkit-print-color-adjust:exact!important;print-color-adjust:exact!important}body{padding:0;background:#fff}.cover{break-after:page}.book-section{margin-top:0;margin-bottom:12mm}.reveal-spread,.media-entry,.memory-entry,.song-entry{break-inside:avoid}.book-section:nth-of-type(2){break-before:auto}a{color:inherit;text-decoration:none}}
    </style></head><body><main class="book"><header class="cover"><p class="eyebrow">A LITTLE WORLD, MADE WITH LOVE</p><h1>${escapeHtml(recipientName)}’s Birthday Memory Book</h1><p>A keepsake of the wishes, surprises, moments and words gathered here.</p><p>♡ ✦ ♡</p></header>
      ${section("Photos & Videos",mediaItems,"The moments you opened and kept close.")}
      ${section("Personal Memories",memoryItems,"Little moments you discovered in the keepsake chapter.")}
      ${section("Birthday Wishes",wishItems,"The wishes you opened, gathered here to keep.")}
      ${section("Letters",letterItems,"The letters you unfolded and read.")}
      ${section("Soundtrack",songItems,"A little collection of songs chosen for you.")}
      <footer class="footer"><b>♡</b>MADE WITH LOVE IN BIRTHDAYVERSE<br/>May these little moments stay close, always.</footer></main><script>
      window.addEventListener('load',()=>{const images=[...document.images];Promise.all(images.map(img=>img.complete?Promise.resolve():new Promise(resolve=>{img.addEventListener('load',resolve,{once:true});img.addEventListener('error',resolve,{once:true});setTimeout(resolve,3500)}))).then(()=>setTimeout(()=>window.print(),500));});
    </script></body></html>`;
    const printWindow = window.open("", "_blank", "width=1000,height=760");
    if (!printWindow) { setPageMessage("Please allow pop-ups to save your colourful memory book ♡"); return; }
    printWindow.document.open(); printWindow.document.write(html); printWindow.document.close();
  };

  return <main className={`birthday-journey theme-${activeTheme}`} onClick={event => {
    const target = event.target as HTMLElement;
    if (target.closest("button, a, [role='button'], .big-envelope")) {
      playUiClick();
      if (!firstGestureHandled.current) {
        firstGestureHandled.current = true;
        const audio = audioRef.current;
        if (audio && currentSong && !userPausedMusic.current && audio.paused) {
          audio.play().then(() => setPlaying(true)).catch(() => {
            setPlayerMessage("Tap the music note to start your birthday soundtrack.");
          });
        }
      }
    }
  }}>
    {entryStep !== "journey" && <div className={`birthday-entry entry-theme-${props.experience.theme}`} aria-live="polite">
      <div className="entry-sparkles" aria-hidden="true"><span>✦</span><span>♡</span><span>✧</span><span>˚</span><span>✦</span></div>
      <AnimatePresence mode="wait">
        {entryStep === "intro" && <motion.section key="intro" className="entry-card" initial={{opacity:0,y:22,scale:.96}} animate={{opacity:1,y:0,scale:1}} exit={{opacity:0,y:-18,scale:.98}} transition={{duration:.55}}>
          <div className="entry-lock-icon">✿</div><span className="entry-kicker">A LITTLE SOMETHING SPECIAL ♡</span><h1>I made something<br/>special for you</h1><p>A little world of love, laughter and memories — just for you, {recipientName}.</p>
          <div className="entry-character" aria-hidden="true"><span>ʕ•ᴥ•ʔ</span><i>♡</i><i>✦</i></div>
          <button className="entry-primary" onClick={()=>setEntryStep("question")}>LET’S START <ArrowRight size={16}/></button><small>Made with love, just for you</small>
        </motion.section>}
        {entryStep === "question" && <motion.section key="question" className="entry-card entry-question" initial={{opacity:0,scale:.9}} animate={{opacity:1,scale:1}} exit={{opacity:0,scale:1.05}}>
          <div className="entry-character big" aria-hidden="true">ʕᵔᴥᵔʔ</div><span className="entry-kicker">ONE TINY QUESTION</span><h2>Do you want to see<br/>your surprise?</h2><p>I promise it’s a special one 💗</p><div className="entry-choice-row"><button
            className="entry-no"
            style={{ transform: `translate(${noOffset.x}px, ${noOffset.y}px)` }}
            onPointerEnter={() => {
              setNoCount(value => value + 1);
              const moves = [{x:72,y:-38},{x:-64,y:42},{x:84,y:34},{x:-78,y:-32},{x:0,y:54}];
              setNoOffset(moves[noCount % moves.length]);
            }}
            onFocus={() => setNoOffset({x:64,y:-24})}
            onClick={() => setNoMessageOpen(true)}
          >{["No","Are you sure?","Really?","Think again!","Please? 🥺"][Math.min(noCount,4)]}</button><button className="entry-primary" onClick={()=>setEntryStep("wrapping")}>YES! <Heart size={15} fill="currentColor"/></button></div>
          {noMessageOpen && <motion.div className="no-thankyou-popup" initial={{opacity:0,y:12,scale:.92}} animate={{opacity:1,y:0,scale:1}} role="dialog" aria-modal="true" aria-label="A tiny request">
            <span className="no-popup-heart">🥺💗</span><strong>Oh no, don’t make me sad!</strong>
            <p>I made this tiny universe just for you. Give that YES a little chance? I promise there are smiles waiting inside.</p>
            <button type="button" onClick={()=>{setNoMessageOpen(false);setEntryStep("wrapping")}}>Okay, show me! ♡</button>
            <button type="button" className="no-popup-dismiss" onClick={()=>setNoMessageOpen(false)}>Let me think…</button>
          </motion.div>}
          <small>{noCount>0?"Hehe… that little NO is feeling shy today. The surprise is waiting ♡":"Your surprise is only one yes away."}</small>
        </motion.section>}
        {entryStep === "wrapping" && <motion.section key="wrapping" className="entry-card entry-wrapping" initial={{opacity:0,scale:.85}} animate={{opacity:1,scale:1}}><div className="wrapping-orbit"><span>♡</span><span>✦</span><span>✧</span><div className="wrapping-heart">{recipientName.slice(0,1).toUpperCase()}</div></div><h2>Wrapping your surprise… 🎁</h2><div className="wrapping-progress"><span/></div><p>Gathering all the little things made just for you.</p></motion.section>}
        {entryStep === "letter" && <motion.section key="letter" className="entry-card entry-letter" initial={{opacity:0,y:35}} animate={{opacity:1,y:0}} exit={{opacity:0,scale:.96}}><span className="entry-kicker">A NOTE FROM THE HEART</span><h2>{introLetter?.title || "A little note for you"}</h2><div className="entry-letter-paper"><span>♡</span><p>My dearest {recipientName},</p><p>{introLetter?.body || welcomeMessage}</p><strong>With love, always ♡</strong></div><button className="entry-primary" onClick={()=>setEntryStep("gift")}>LET’S EXPLORE ANOTHER SURPRISE <ArrowRight size={16}/></button></motion.section>}
        {entryStep === "gift" && <motion.section key="gift" className="entry-card entry-gift" initial={{opacity:0,y:25}} animate={{opacity:1,y:0}}><span className="entry-kicker">THE LAST LITTLE REVEAL</span><h2>There’s a gift for you! 🎁</h2><button type="button" className={`gift-box ${giftOpened?"gift-box-open":""}`} onClick={()=>{setGiftOpened(true);triggerSparkleBurst()}} aria-label="Open your birthday gift"><span className="gift-lid"/><span className="gift-ribbon-v"/><span className="gift-ribbon-h"/><span className="gift-bow">♡</span><span className="gift-inside">✦</span></button>{giftOpened?<><p className="gift-reveal-copy">A whole universe of memories, wishes and love is waiting inside.</p><button className="entry-primary" onClick={()=>setEntryStep("journey")}>ENTER YOUR BIRTHDAY WORLD <ArrowRight size={16}/></button></>:<small>Click the gift to open it!</small>}</motion.section>}
      </AnimatePresence>
    </div>}
    <AnimatePresence>{sparkleBurst > 0 && <motion.div key={sparkleBurst} className="birthday-sparkle-burst" aria-hidden="true" initial={{opacity:0}} animate={{opacity:1}} exit={{opacity:0}}>{Array.from({length:36},(_,index)=><i key={index} style={{"--spark-index":index,left:`${(index*41+5)%97}%`,top:`${(index*29+8)%85}%`} as React.CSSProperties}>{["✦","✧","✺","♡","·","✴","❋","✷"][index%8]}</i>)}</motion.div>}</AnimatePresence>
    <AnimatePresence>{candleOut && activeId === "celebration" && <motion.div className="birthday-confetti-rain" aria-hidden="true" initial={{opacity:0}} animate={{opacity:1}} exit={{opacity:0}}>{Array.from({length:68},(_,index)=><i key={index} style={{"--confetti-x":`${(index*47+9)%100}%`,"--confetti-delay":`${(index%17)*-.19}s`,"--confetti-duration":`${4.8+(index%7)*.42}s`,"--confetti-rotate":`${(index*37)%180}deg`,"--confetti-size":`${5+(index%4)*2}px`} as React.CSSProperties}>{["","","✦","","♡","","✧"][index%7]}</i>)}</motion.div>}</AnimatePresence>
    {creatorPreview && <div className="journey-preview-ribbon"><span><EyeMini/> PRIVATE CREATOR PREVIEW</span><a href={studioUrl}><ArrowLeft size={13}/> Back to your studio</a></div>}
    <audio
      ref={audioRef}
      preload="metadata"
      onTimeUpdate={onAudioTime}
      onLoadedMetadata={event=>setDuration(event.currentTarget.duration||0)}
      onPause={() => setPlaying(false)}
      onPlay={event => {
        const activeAudio = event.currentTarget;

        document
          .querySelectorAll<HTMLMediaElement>("audio, video")
          .forEach((otherMedia) => {
            if (otherMedia !== activeAudio) {
              otherMedia.pause();
            }
          });

        setPlaying(true);
      }}
      onEnded={() => {
        setPlaying(false);
        if (songs.length > 1) changeSong(1, true);
        else if (audioRef.current) audioRef.current.currentTime = clipStart;
      }}
      onError={() => {
        autoPlayAfterSongChange.current = false;
        setPlaying(false);
        setPlayerMessage("This soundtrack track could not be loaded. Check that its audio URL is publicly accessible.");
      }}
    />
    {entryStep === "journey" && <><header className="journey-topline">
      <div className="journey-brand-cluster"><span className="journey-brand"><Heart size={14} fill="currentColor"/> BIRTHDAYVERSE</span><button type="button" className="journey-theme-switch" onClick={cycleTheme} aria-label={`Change theme. Current theme: ${activeTheme}`} title="Change the birthday universe theme"><Palette size={16}/><span>THEME</span></button></div>
      <span className="journey-for">A LITTLE WORLD FOR {recipientName.toUpperCase()}</span>
      <div className="journey-header-actions">

        <span className="journey-page-count">{String(page + 1).padStart(2, "0")} <i>/</i> {String(pages.length).padStart(2, "0")}</span>
      </div>
    </header>

    <div
      className="journey-stage"
      aria-live="polite"
      onTouchStart={event => { touchStartX.current = event.touches[0]?.clientX ?? null; }}
      onTouchEnd={event => {
        if (touchStartX.current === null) return;
        const delta = (event.changedTouches[0]?.clientX ?? touchStartX.current) - touchStartX.current;
        if (Math.abs(delta) > 65) go(delta < 0 ? 1 : -1);
        touchStartX.current = null;
      }}
      onPointerDown={event => { if (event.pointerType === "mouse") pointerStartX.current = event.clientX; }}
      onPointerUp={event => {
        if (pointerStartX.current === null) return;
        const delta = event.clientX - pointerStartX.current;
        if (Math.abs(delta) > 85) go(delta < 0 ? 1 : -1);
        pointerStartX.current = null;
      }}
    >
      <AnimatePresence mode="wait" initial={false}>
        <motion.section key={activeId} className={`journey-page journey-chapter journey-${activeId}`} initial={{ opacity: 0, y: 18, scale: .985 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: -12, scale: .99 }} transition={{ duration: 0.42, ease: [0.22, 1, 0.36, 1] }}>
          {activeId === "empty" && <div className="chapter-content"><p className="journey-eyebrow">A LITTLE WORLD, JUST FOR YOU</p><h2>Your surprise<br/><em>is waiting.</em></h2><p className="chapter-intro">{welcomeMessage}</p><p className="chapter-small-note">The creator has not enabled any chapters yet.</p></div>}
          {activeId === "cover" && <div className="cover-content">
            <div className="cover-orbit"><span>✦</span><span>♡</span></div>
            <p className="journey-eyebrow">A SECRET WORLD, GATHERED WITH LOVE</p>
            <h1>For you,<br/><em>{recipientName}.</em></h1>
            <p className="cover-welcome">{welcomeMessage}</p>
            <motion.button type="button" className="big-envelope" aria-label="Open your birthday letter" onClick={() => go(1)} initial={{ y: 18, opacity: 0 }} animate={{ y: [0, -5, 0], opacity: 1 }} transition={{ y: { duration: 5, repeat: Infinity, ease: "easeInOut" }, opacity: { duration: .5 } }}>
              <span className="big-envelope-flap"/><span className="big-envelope-paper"><span>A little note</span><b>♡</b></span><span className="big-envelope-front"/><span className="big-envelope-seal">♡</span>
            </motion.button>
            <p className="cover-caption">Turn each page slowly. Every one holds a little piece of you.</p>
          </div>}

          {activeId === "grand-entrance" && <div className="chapter-content entrance-content birthday-message-screen" role="button" tabIndex={0} aria-label="Continue to the balloon surprises" onClick={() => go(1)} onKeyDown={event => { if (event.key === "Enter" || event.key === " ") { event.preventDefault(); go(1); } }}><div className="chapter-decor">✧　♡　✦</div><p className="journey-eyebrow">A LITTLE PARTY · A LITTLE BEGINNING</p><h2>Today, the universe<br/><em>celebrates you.</em></h2><div className="entrance-note"><Sparkles/><p>Some people make ordinary moments feel extraordinary. You are one of those people, and this little world is here to remind you.</p><span>— with all my love</span></div><p className="chapter-small-note">Tap this little message to discover what is waiting next. ♡</p></div>}

          {activeId === "balloon-surprises" && <div className="chapter-content balloon-surprise-screen">
            <p className="journey-eyebrow">LITTLE THOUGHTS, JUST FOR YOU</p>
            <h2>A few things<br/><em>you should know.</em></h2>
            <p className="chapter-intro">Choose a balloon. There is a little message waiting inside each one.</p>
            <div className="balloon-garden"><div className="balloon-field">{(balloonMessages.length ? balloonMessages : ["You make ordinary days feel brighter.", "Your kindness leaves a little sparkle everywhere.", "May this year bring you the happiness you give others.", "Never forget how deeply loved you are."]).map((message,index)=><motion.button type="button" key={index} className={`wish-balloon balloon-${index%6} ${burstingBalloons.includes(String(index)) ? "bursting" : ""} ${poppedBalloons.includes(String(index)) ? "popped" : ""}`} aria-label={poppedBalloons.includes(String(index)) ? `Balloon ${index+1}, already opened` : `Pop balloon ${index+1}`} disabled={poppedBalloons.includes(String(index)) || burstingBalloons.includes(String(index))} onClick={()=>{const key=String(index);setBurstingBalloons(old=>[...old,key]);window.setTimeout(()=>{setBurstingBalloons(old=>old.filter(item=>item!==key));setPoppedBalloons(old=>old.includes(key)?old:[...old,key]);setSelectedBalloon(index);},420);}} whileTap={{scale:.92}}><span className="balloon-knot"/><span>♡</span></motion.button>)}</div></div>
            <p className="balloon-progress">{poppedBalloons.length} of {(balloonMessages.length || 4)} little wishes discovered</p>
            <AnimatePresence>{selectedBalloon !== null && <motion.div className="balloon-reveal-overlay" initial={{opacity:0}} animate={{opacity:1}} exit={{opacity:0}} onClick={()=>setSelectedBalloon(null)}><motion.article className="balloon-reveal-card" initial={{opacity:0,scale:.72,y:24}} animate={{opacity:1,scale:1,y:0}} exit={{opacity:0,scale:.86,y:12}} onClick={event=>event.stopPropagation()}><span className="balloon-confetti" aria-hidden="true">✦　˚　✧　♡　✦</span><p className="journey-eyebrow">A LITTLE NOTE FOR YOU</p><h3>{`A reminder, ${recipientName}.`}</h3><p>{(balloonMessages.length ? balloonMessages : ["You make ordinary days feel brighter.", "Your kindness leaves a little sparkle everywhere.", "May this year bring you the happiness you give others.", "Never forget how deeply loved you are."])[selectedBalloon]}</p><small>Tap anywhere outside this note to return to the balloons ♡</small></motion.article></motion.div>}</AnimatePresence>
          </div>}

          {activeId === "memory-museum" && <div className="chapter-content memory-museum-screen"><p className="journey-eyebrow">A COLLECTION OF LITTLE FOREVERS</p><h2>Little moments,<br/><em>kept close.</em></h2><p className="chapter-intro">Choose a collection and wander through every little memory.</p>{media.length > 0 ? <div className="memory-collections">{(["IMAGE","VIDEO"] as const).map(type=>{const items=media.filter(item=>item.type===type);if(!items.length)return null;const first=items[0];return <button type="button" key={type} className="memory-collection-tile" onClick={()=>openMediaAt(first)} aria-label={`Open ${items.length} ${type==="IMAGE"?"photo":"video"} memories`}><span className="memory-collection-preview">{items.slice(0,4).map((item,index)=><span className={`memory-collection-thumb thumb-${index}`} key={item.id}>{type==="VIDEO"?<><video src={item.url} muted playsInline preload="metadata"/><i><Play size={16} fill="currentColor"/></i></>:failedMediaIds.includes(item.id)?<Heart size={20}/>:<img src={item.url} alt={item.caption||"Memory preview"} loading="lazy" onError={()=>setFailedMediaIds(old=>old.includes(item.id)?old:[...old,item.id])}/>}</span>)}{items.length>4&&<span className="memory-collection-more">+{items.length-4}</span>}</span><span className="memory-collection-info"><strong>{type==="IMAGE"?"Our photo album":"Little films"}</strong><small>{items.length} {type==="IMAGE"?"photographs":"videos"} · Tap to explore</small></span><span className="memory-collection-arrow">↗</span></button>})}</div> : memories.length > 0 ? <div className="memory-single-card"><span className="ticket-heart">✧</span><strong>{memories[memoryTextIndex]?.title}</strong><p>{memories[memoryTextIndex]?.description||"A little moment worth keeping forever."}</p>{memories[memoryTextIndex]?.happenedAt && <time>{new Date(memories[memoryTextIndex].happenedAt!).toLocaleDateString()}</time>}<div className="memory-single-controls"><button type="button" disabled={memoryTextIndex===0} onClick={()=>setMemoryTextIndex(index=>Math.max(0,index-1))}>PREVIOUS</button><button type="button" disabled={memoryTextIndex===memories.length-1} onClick={()=>setMemoryTextIndex(index=>Math.min(memories.length-1,index+1))}>NEXT</button></div></div> : <div className="empty-chapter"><BookHeart/><p>The memory album is waiting for its first little forever.</p></div>}<p className="chapter-small-note">Your memories stay here, one beautiful moment at a time. ♡</p></div>}

          {activeId === "letters" && <div className="chapter-content letter-chapter-content"><p className="journey-eyebrow">SEALED WITH A LITTLE LOVE</p><h2>Letters from<br/><em>the heart.</em></h2><p className="chapter-intro">Some words deserve their own beautiful envelope.</p>{letters.length ? <div className="letter-boxes">{letters.map((letter, index) => { const locked = letter.revealAt && new Date(letter.revealAt).getTime() > Date.now(); const opened = openedLetters.includes(letter.id); return <motion.article key={letter.id} className={`letter-box ${opened ? "letter-open" : ""}`} layout><button className="letter-envelope" disabled={!!locked} onClick={() => { if (opened) closeLetter(letter.id); else { setOpenedLetters(old => old.includes(letter.id) ? old : [...old, letter.id]); triggerSparkleBurst(); } }}><span className="letter-envelope-seal">♡</span><span><b>{letter.title}</b><small>{locked ? `Opens ${new Date(letter.revealAt!).toLocaleDateString()}` : opened ? "Close this little letter" : "A letter, just for you · Open me"}</small></span><ChevronDown size={16}/></button><AnimatePresence>{opened && !locked && <motion.div className="vintage-letter" initial={{ opacity: 0, height: 0, y: -12 }} animate={{ opacity: 1, height: "auto", y: 0 }} exit={{ opacity: 0, height: 0, y: -12 }} transition={{ duration: .65 }}><div className="letter-paper-inner"><span className="letter-paper-flower">❀</span><p className="letter-dear">My dearest {recipientName},</p><p className="letter-body-text">{letter.body}</p><p className="letter-signoff">With love, always <span>♡</span></p><button className="letter-return-envelope" onClick={()=>closeLetter(letter.id)}>↶ Fold it back into its envelope</button></div></motion.div>}</AnimatePresence></motion.article>; })}</div> : <div className="empty-chapter"><BookHeart/><p>A little letter will find its way here soon.</p></div>}</div>}

          {activeId === "celebration" && <div className={`chapter-content cake-chapter-content ${candleOut ? "is-birthday-reveal" : ""}`}><p className="journey-eyebrow">A WISH, A FLAME, A LITTLE MAGIC</p><h2>Make a wish,<br/><em>sweet soul.</em></h2><p className="chapter-intro">Close your eyes for a moment. Think of something beautiful.</p><div className={`cake-reveal-stage ${candleOut ? "is-celebrating" : ""}`}><div className={`birthday-cake ${candleOut ? "candle-is-out cake-next-ready" : ""} ${wishMade && !candleOut ? "cake-ready-to-blow" : ""}`} role={wishMade ? "button" : undefined} tabIndex={wishMade ? 0 : undefined} aria-label={!wishMade ? undefined : candleOut ? "Tap the cake to open the next surprise" : "Tap the candle flame to blow it out"} onClick={() => { if (wishMade && !candleOut) { extinguish(); } else if (wishMade && candleOut) { go(1); } }} onKeyDown={event => { if (wishMade && (event.key === "Enter" || event.key === " ")) { event.preventDefault(); if (candleOut) go(1); else extinguish(); } }}><div className="cake-top-icing"/><div className="candle-assembly" aria-hidden="true"><div className="cake-flame"><span/></div><div className="cake-wick"/><div className="cake-candle"/></div><div className="cake-layer cake-layer-one"/><div className="cake-layer cake-layer-two"/><div className="cake-plate"/><div className="cake-sprinkles">✦　♡　✧　♡　✦</div></div>{candleOut && <motion.div className="wish-complete birthday-candle-greeting" initial={{ opacity: 0, scale: .72, y: 18 }} animate={{ opacity: 1, scale: 1, y: 0 }} transition={{ type: "spring", stiffness: 150, damping: 17 }}><span className="greeting-ornament">✧　♡　✦</span><strong>Happy Birthday, {recipientName}!</strong><small>May this year bring you the kind of magic you give to everyone around you.</small><small className="cake-next-hint">Tap the cake for your next little surprise ✧</small></motion.div>}</div>{!wishMade ? <button className="journey-primary" onClick={() => { setWishMade(true); if (currentSong && audioRef.current?.paused) void playPause(); }}><Sparkles size={16}/> MAKE A WISH</button> : !candleOut ? <div className="blow-controls"><p className="wish-whisper">Your wish is safe here. Tap the little flame to let it go.</p></div> : null}</div>}

          {activeId === "personal-games" && <div className="chapter-content"><p className="journey-eyebrow">A LITTLE PLAYFUL DETOUR</p><h2>How well do you<br/><em>know your story?</em></h2><p className="chapter-intro">A tiny memory game. Pick a keepsake and see what is tucked behind it.</p>{memories.length ? <div className="memory-game-grid">{memories.slice(0, 6).map((memory, index) => <button type="button" key={memory.id} className={`game-memory-card ${viewedGameMemoryIds.includes(memory.id)?"was-viewed":""}`} onClick={() => {setViewedGameMemoryIds(old=>old.includes(memory.id)?old:[...old,memory.id]);setNoteUntied(false);setSelectedGameMemory(memory)}}><span>{["♡", "✦", "☾", "❀", "✧", "∞"][index % 6]}</span><small>A LITTLE KEEPSAKE</small><strong>{memory.title}</strong></button>)}</div> : <div className="empty-chapter"><Stars/><p>The game will come alive when the Memory Museum has a few moments.</p></div>}<p className="chapter-small-note">Choose a little keepsake to reveal its story.</p></div>}

          {activeId === "final-surprise" && <div className="chapter-content final-chapter-content"><div className="final-orbit-heart">♡</div><p className="journey-eyebrow">ONE LAST LITTLE THING</p><h2>And one more thing,<br/><em>{recipientName}…</em></h2><p className="chapter-intro">The best part of a birthday it&apos;s the candles. It&apos;s being reminded how loved you are.</p>{!finalRevealed ? <button className={`final-gift-button ${finalGiftOpened?"is-open":""}`} onClick={() => {setFinalGiftOpened(true);triggerSparkleBurst()}} aria-label="Open the final birthday gift" disabled={finalGiftOpened}><span className="final-gift-lid"/><span className="final-gift-ribbon"/><span className="final-gift-bow">♡</span><span className="final-gift-spark">✦</span></button> : <motion.div className="final-gift-note" initial={{ opacity: 0, y: 25, scale: .92 }} animate={{ opacity: 1, y: 0, scale: 1 }}><span>✧</span><p>May this next chapter be gentle with your heart, generous with its joy, and full of little moments that become your favourite memories.</p><strong>You are loved. More than words can hold. ♡</strong></motion.div>}<p className="gift-hint">{finalRevealed?"Your little surprise is open. Keep this feeling close.":"Click the gift to open it!"}</p>{finalRevealed && <><motion.section className="recipient-feedback-finale" initial={{opacity:0,y:18}} animate={{opacity:1,y:0}}><p className="journey-eyebrow">A LITTLE NOTE BACK</p><h3>How did this little world make you feel?</h3><p>Your words will find their way back to the person who made this for you.</p><RecipientFeedback experienceId={props.experience.id} recipientName={recipientName}/></motion.section><motion.div className="final-memory-actions" initial={{opacity:0,y:14}} animate={{opacity:1,y:0}}><p>Would you like to keep this little world close?</p><button type="button" className="journey-primary" onClick={() => { setPage(0); setWishMade(false); setCandleOut(false); setPoppedBalloons([]); setBurstingBalloons([]); setSelectedBalloon(null); setOpenedLetters([]); setCompletedLetters([]); setOpenedMediaIds([]); setFailedMediaIds([]); setViewedGameMemoryIds([]); setRevealedMemory(null);  setMemoryTextIndex(0); setFinalGiftOpened(false); setFinalRevealed(false); setSelectedGameMemory(null); setPageMessage("A fresh little journey, just for you ♡"); }}><Heart size={15}/> EXPERIENCE IT AGAIN</button><button type="button" className="final-download-button" onClick={downloadMemoryBook}><Stars size={15}/> SAVE MEMORY BOOK AS PDF</button><small>Opens a print-ready memory book. Choose “Save as PDF” in your browser to keep it.</small></motion.div></>}<div className="final-stars">✦　˚　♡　˚　✧</div></div>}

        </motion.section>
      </AnimatePresence>
      <div className="journey-navigation" aria-label="Birthday surprise navigation">
        <AnimatePresence>{pageMessage && <motion.div className="journey-transition-note" role="status" initial={{opacity:0,y:10,scale:.94}} animate={{opacity:1,y:0,scale:1}} exit={{opacity:0,y:-8,scale:.96}}>{pageMessage}</motion.div>}</AnimatePresence>
        <button type="button" className="journey-nav-back" onClick={() => go(-1)} disabled={page===0}><ArrowLeft size={15}/> BACK</button>
        {activeId !== "final-surprise" && (activeId !== "celebration" || candleOut) && <button type="button" className="journey-nav-next" onClick={() => canAdvance && go(1)} disabled={!canAdvance || selectedBalloon!==null} aria-label={canAdvance?"Continue to the next surprise":"Complete this surprise to continue"}>{nextSurpriseLabel}<ArrowRight size={15}/></button>}
        {activeId === "final-surprise" && <span className="journey-nav-finish">YOU MADE IT TO THE END ♡</span>}
      </div>
    </div>

    {songs.length > 0 && <div className="music-flow-field" aria-hidden="true">
      <span className="music-float-note music-float-note-1">♪</span>
      <span className="music-float-note music-float-note-2">♫</span>
      <span className="music-float-note music-float-note-3">♬</span>
      <span className="music-float-note music-float-note-4">♩</span>
      <span className="music-float-note music-float-note-5">♪</span>
      <span className="music-float-note music-float-note-6">♫</span>
      <span className="music-float-note music-float-note-7">♬</span>
      <span className="music-float-note music-float-note-8">♩</span>
      <span className="music-float-note music-float-note-9">♪</span>
      <span className="music-float-note music-float-note-10">♫</span>
      <span className="music-float-note music-float-note-11">♬</span>
      <span className="music-float-note music-float-note-12">♩</span>
      <span className="music-float-note music-float-note-13">♪</span>
      <span className="music-float-note music-float-note-14">♫</span>
      <span className="music-float-note music-float-note-15">♬</span>
      <span className="music-float-note music-float-note-16">♩</span>
    </div>}
    {songs.length > 0 && <>
      <button ref={musicLauncherRef} type="button" className={`journey-music-launcher ${playing ? "is-playing" : ""}`} onClick={() => setMusicOpen(value => !value)} aria-label={musicOpen ? "Close music controls" : "Open music controls"} aria-expanded={musicOpen}>
        <Music2 size={20}/><span className="music-launcher-pulse"/>
      </button>
      <AnimatePresence>
        {musicOpen && <motion.aside ref={musicPlayerRef} className="journey-music-player" aria-label="Birthday music player" initial={{opacity:0,y:14,scale:.96}} animate={{opacity:1,y:0,scale:1}} exit={{opacity:0,y:10,scale:.97}} transition={{duration:.2}}>
          <div className="player-track-icon"><Music2 size={18}/></div>
          <div className="player-track-info"><strong>{currentSong?.title||"Birthday soundtrack"}</strong><small>{currentSong?.artist||"A song picked for you"}</small><input aria-label="Song progress" type="range" min={clipStart} max={clipEnd||duration||Math.max(progress+1,1)} step="0.1" value={Math.min(progress,clipEnd||duration||progress)} onChange={event=>seekAudio(Number(event.target.value))}/></div>
          <button type="button" onClick={()=>changeSong(-1, playing)} aria-label="Previous song"><SkipBack size={16}/></button>
          <button type="button" className="player-play" onClick={playPause} aria-label={playing?"Pause":"Play"}>{playing?<Pause size={16} fill="currentColor"/>:<Play size={16} fill="currentColor"/>}</button>
          <button type="button" onClick={()=>changeSong(1, playing)} aria-label="Next song"><SkipForward size={16}/></button>
          <button type="button" onClick={()=>setMuted(value=>!value)} aria-label={muted?"Unmute":"Mute"}>{muted?<VolumeX size={16}/>:<Volume2 size={16}/>}</button>
          <input className="player-volume" type="range" min="0" max="1" step="0.05" value={muted?0:volume} aria-label="Volume" onChange={event=>{setVolume(Number(event.target.value));setMuted(false)}}/>
        </motion.aside>}
      </AnimatePresence>
    </>}
    {playerMessage && <div className="player-message journey-audio-error" role="status"><span>{playerMessage}</span><button type="button" aria-label="Dismiss audio message" onClick={() => setPlayerMessage("")}>×</button></div>}
    <footer className="journey-footer"><span>SWIPE OR DRAG GENTLY TO EXPLORE</span><span>MADE WITH LOVE ♡</span></footer>
    </>}
    <AnimatePresence>{selectedGameMemory && <motion.div className="game-memory-reveal" role="dialog" aria-modal="true" aria-label={selectedGameMemory.title} initial={{opacity:0}} animate={{opacity:1}} exit={{opacity:0}} onClick={() => {setSelectedGameMemory(null);setNoteUntied(false)}}><motion.div className={`game-memory-reveal-card parchment-note ${noteUntied?"note-unrolled":""}`} initial={{opacity:0,scale:.82,y:28,rotateX:8}} animate={{opacity:1,scale:1,y:0,rotateX:0}} exit={{opacity:0,scale:.9,y:12}} transition={{type:"spring",stiffness:180,damping:20}} onClick={event=>event.stopPropagation()}><span className="reveal-sparkle">✧　✦　♡</span><div className={`parchment-roll ${noteUntied?"is-unrolled":""}`} role="button" tabIndex={0} aria-label={noteUntied?"Roll and tie this keepsake":"Untie the ribbon to read this keepsake"} onClick={()=>{setNoteUntied(value=>!value);if(!noteUntied)triggerSparkleBurst()}} onKeyDown={event=>{if(event.key==="Enter"||event.key===" "){event.preventDefault();setNoteUntied(value=>!value);if(!noteUntied)triggerSparkleBurst()}}}><span className="parchment-ribbon">♡</span><span className="parchment-roll-top"/><div className="parchment-paper"><p className="journey-eyebrow">A LITTLE KEEPSAKE, JUST FOR YOU</p><h2>{selectedGameMemory.title}</h2>{noteUntied?<><p>{selectedGameMemory.description || "A little forever, kept close."}</p>{selectedGameMemory.happenedAt&&<small>{new Date(selectedGameMemory.happenedAt).toLocaleDateString()}</small>}<span className="parchment-action-hint">Tap the parchment to roll it gently back ♡</span></>:<p className="parchment-prompt">A tiny note, tied with a little love.<br/><strong>Tap the ribbon to untie your surprise ✧</strong></p>}</div><span className="parchment-roll-bottom"/></div><button type="button" className="parchment-close" onClick={()=>{setSelectedGameMemory(null);setNoteUntied(false)}}>Close keepsake</button></motion.div><span className="reveal-floating-star star-one">✦</span><span className="reveal-floating-star star-two">✧</span><span className="reveal-floating-star star-three">♡</span></motion.div>}</AnimatePresence>
    <AnimatePresence>{selectedMediaItem && <motion.div className="memory-lightbox memory-story-viewer" role="dialog" aria-modal="true" aria-label="Memory viewer" initial={{opacity:0}} animate={{opacity:1}} exit={{opacity:0}} onClick={()=>setSelectedMedia(null)}><button type="button" className="memory-lightbox-close" aria-label="Close memory" onClick={()=>setSelectedMedia(null)}>×</button><motion.div className="memory-story-layout" initial={{opacity:0,y:20,scale:.98}} animate={{opacity:1,y:0,scale:1}} exit={{opacity:0,y:12}} onClick={e=>e.stopPropagation()}><div className="memory-story-media">{selectedMediaItem.type==="VIDEO"?<video key={selectedMediaItem.id} src={selectedMediaItem.url} controls autoPlay playsInline onPlay={()=>audioRef.current?.pause()}/>:<img src={selectedMediaItem.url} alt={selectedMediaItem.caption||"Birthday memory"}/>}<div className="memory-story-counter">{selectedMediaPosition+1} / {selectedMediaCollection.length}</div>{selectedMediaCollection.length>1&&<div className="memory-story-controls"><button type="button" aria-label="Previous memory" onClick={()=>{const item=selectedMediaCollection[(selectedMediaPosition-1+selectedMediaCollection.length)%selectedMediaCollection.length];setOpenedMediaIds(old=>old.includes(item.id)?old:[...old,item.id]);setSelectedMedia(item.id)}}>‹</button><button type="button" aria-label="Next memory" onClick={()=>{const item=selectedMediaCollection[(selectedMediaPosition+1)%selectedMediaCollection.length];setOpenedMediaIds(old=>old.includes(item.id)?old:[...old,item.id]);setSelectedMedia(item.id)}}>›</button></div>}</div><aside className="memory-story-description"><span className="journey-eyebrow">{selectedMediaItem.type==="VIDEO"?"A LITTLE FILM":"A LITTLE MOMENT"}</span><h2>{selectedMediaItem.type==="VIDEO"?"A memory in motion":"A moment to keep"}</h2><p>{selectedMediaItem.caption||"A moment worth keeping close, always."}</p><small>{selectedMediaItem.type==="VIDEO"?"Watch, pause and revisit this little memory whenever you like.":"Take your time with this little piece of your story."}</small><button type="button" className="journey-primary" onClick={()=>setSelectedMedia(null)}>KEEP THIS MOMENT CLOSE ♡</button></aside></motion.div></motion.div>}</AnimatePresence>
  </main>;
}

function EyeMini() { return <span aria-hidden="true">◉</span>; }
