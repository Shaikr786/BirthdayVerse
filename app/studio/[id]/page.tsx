import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { ArrowLeft, AudioLines, BookHeart, CalendarDays, Check, ChevronRight, Eye, Film, Heart, ImagePlus, Music2, Plus, Save, Sparkles, Trash2, WandSparkles } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { prisma } from "@/lib/prisma";
import { birthdaySections } from "@/lib/sections";
import { addFavouriteSong, addMemory, deleteStudioItem, moveFavouriteSong, updateMediaCaption, publishExperience, saveExperienceSettings, updateLetter, updateMemory } from "@/app/actions";
import SongClipEditor from "@/components/SongClipEditor";
import SongUploadForm from "@/components/SongUploadForm";
import MemoryMediaUpload from "@/components/MemoryMediaUpload";
import LetterCreateForm from "@/components/LetterCreateForm";
import MediaDeleteForm from "@/components/MediaDeleteForm";
import ShareExperienceLink from "@/components/ShareExperienceLink";
import { setRecipientPassword, revokeRecipientAccess } from "@/app/actions";
import { signedStorageUrl } from "@/lib/supabase/admin";

export const dynamic = "force-dynamic";

type Props = { params: Promise<{ id: string }>; searchParams: Promise<{ saved?: string; published?: string; accessUpdated?: string; accessRevoked?: string }> };

function sectionEnabled(config: unknown, id: string) {
  if (!config || typeof config !== "object") return true;
  const value = (config as Record<string, unknown>)[id];
  return typeof value === "boolean" ? value : true;
}
function welcomeFrom(config: unknown) {
  if (!config || typeof config !== "object") return "A little universe, made just for you.";
  const value = (config as Record<string, unknown>).welcomeMessage;
  return typeof value === "string" ? value : "A little universe, made just for you.";
}
function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return <label className="studio-field"><span>{label}</span>{children}</label>;
}
function DeleteButton({ experienceId, itemId, kind }: { experienceId: string; itemId: string; kind: string }) {
  return <form action={deleteStudioItem}><input type="hidden" name="experienceId" value={experienceId}/><input type="hidden" name="itemId" value={itemId}/><input type="hidden" name="kind" value={kind}/><button className="icon-action" aria-label="Delete item" title="Delete"><Trash2 size={15}/></button></form>;
}

export default async function ExperienceStudioPage({ params, searchParams }: Props) {
  const { id } = await params;
  const query = await searchParams;
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const experience = await prisma.birthdayExperience.findFirst({
    where: { id, ownerId: user.id },
    include: {
      recipient: true,
      memories: { orderBy: { sortOrder: "asc" } },
      media: { orderBy: { sortOrder: "asc" } },
      letters: { orderBy: { createdAt: "desc" } },
      songs: { orderBy: { sortOrder: "asc" } },
      feedback: { orderBy: { createdAt: "desc" } }
    }
  });
  if (!experience) notFound();
  const [privateMediaUrls, privateSongUrls] = await Promise.all([
    Promise.all(experience.media.map(async asset => ({ id: asset.id, url: await signedStorageUrl("birthday-media", asset.storageKey) }))),
    Promise.all(experience.songs.map(async song => ({ id: song.id, url: await signedStorageUrl("birthday-audio", song.sourceUrl) })))
  ]);
  const mediaUrlById = new Map(privateMediaUrls.map(item => [item.id, item.url]));
  const songUrlById = new Map(privateSongUrls.map(item => [item.id, item.url]));
  const config = experience.sectionConfig;
  const configObject = config && typeof config === "object" ? config as Record<string, unknown> : {};
  const musicClips = configObject.musicClips && typeof configObject.musicClips === "object" ? configObject.musicClips as Record<string, unknown> : {};
  const savedBalloonMessages = Array.isArray(configObject.balloonMessages) ? configObject.balloonMessages.filter((value): value is string => typeof value === "string").slice(0, 12) : [];
  const balloonMessageDefaults = ["You make ordinary days feel brighter.", "Your kindness leaves a little sparkle everywhere.", "May this year bring you the happiness you give others.", "Never forget how deeply loved you are."];

  return (
    <main className="universe min-h-screen px-5 py-7 md:px-8">
      <div className="studio-shell mx-auto max-w-6xl">
        <header className="studio-topbar">
          <Link href="/dashboard" className="universe-logo"><Heart size={15} fill="currentColor"/> BIRTHDAYVERSE</Link>
          <div className="flex flex-wrap items-center gap-2"><Link href={`/birthday/${experience.slug}?preview=1`} className="magical-cta !mt-0"><Eye size={15}/> CREATOR PREVIEW (BYPASSES LOCK)</Link><Link href="/dashboard" className="nav-link inline-flex items-center gap-2"><ArrowLeft size={14}/> Creator realm</Link></div>
        </header>

        {experience.status === "PUBLISHED" && experience.accessEnabled && <ShareExperienceLink slug={experience.slug}/>}
        <section className="studio-panel" id="private-access">
          <div className="panel-heading"><div className="panel-icon"><Heart size={19}/></div><div><p className="eyebrow">PRIVATE RECIPIENT ACCESS</p><h2>Only their little world</h2><p>Set a separate password before publishing. The password is hashed on the server and is never shown in the page source.</p></div></div>
          {query.accessUpdated === "1" && <div className="save-confirm"><Check size={15}/> Password saved. Previous recipient sessions have been revoked.</div>}
          {query.accessRevoked === "1" && <div className="save-confirm"><Check size={15}/> Recipient access has been revoked.</div>}
          <form action={setRecipientPassword} className="editor-form">
            <input type="hidden" name="experienceId" value={experience.id}/>
            <Field label={experience.pinHash ? "Set a new recipient password" : "Create the recipient password"}><input name="recipientPassword" type="password" required minLength={12} maxLength={128} autoComplete="new-password" placeholder="Use at least 12 characters"/></Field>
            <p className="text-xs text-white/50">Changing this password immediately invalidates all previously issued recipient sessions. Share the password separately from the link.</p>
            <button className="soft-button" type="submit"><Save size={15}/> {experience.pinHash ? "CHANGE PRIVATE PASSWORD" : "SET PRIVATE PASSWORD"}</button>
          </form>
          {experience.pinHash && experience.accessEnabled && <form action={revokeRecipientAccess} className="mt-4"><input type="hidden" name="experienceId" value={experience.id}/><button className="soft-button" type="submit">REVOKE RECIPIENT ACCESS</button></form>}
          {!experience.accessEnabled && <p className="mt-3 text-sm text-rose-200">Access is currently revoked. Set a new password to re-enable it.</p>}
          {experience.status === "PUBLISHED" && (!experience.pinHash || !experience.accessEnabled) && <p className="mt-3 text-sm text-rose-200">The recipient link is currently locked. Set a password to enable access again.</p>}
        </section>
        <section className="studio-hero">
          <div className="studio-orbit" aria-hidden="true"><span>✦</span><span>♡</span></div>
          <p className="eyebrow">THE EXPERIENCE STUDIO · PRIVATE CREATOR SPACE</p>
          <h1 className="universe-title">Make it <span>unforgettable.</span></h1>
          <p className="universe-subtitle">Shape every little detail of {experience.recipient?.displayName ?? "their"}’s birthday universe. Your changes are saved to your private experience.</p>
          <div className="studio-meta"><span><Sparkles size={14}/> {experience.title}</span><span><Heart size={14}/> {experience.recipient?.displayName ?? "Birthday person"}</span><span className="draft-pill">{experience.status}</span></div>
          {query.saved === "1" && <div className="save-confirm"><Check size={15}/> Your experience settings are saved.</div>}
          {query.published === "1" && <div className="save-confirm"><Check size={15}/> Your birthday universe is published. Share its private link with the recipient.</div>}
        </section>

        <form action={saveExperienceSettings} className="studio-panel settings-panel">
          <input type="hidden" name="experienceId" value={experience.id}/>
          <div className="panel-heading"><div className="panel-icon"><WandSparkles size={19}/></div><div><p className="eyebrow">01 · THE CANVAS</p><h2>Set the feeling</h2><p>Give this little world its name, message and atmosphere.</p></div></div>
          <fieldset className="theme-preview-row" aria-label="Choose a visual theme"><legend className="sr-only">Choose a visual theme</legend>
            <label className={`theme-swatch theme-cinema ${experience.theme === "cinematic" ? "selected" : ""}`}><input className="theme-choice-input" type="radio" name="theme" value="cinematic" defaultChecked={experience.theme === "cinematic"}/><span>✦</span><strong>MIDNIGHT CINEMATIC</strong><small>Deep plum · rose gold · dramatic glow</small></label>
            <label className={`theme-swatch theme-rose ${experience.theme === "rose-garden" ? "selected" : ""}`}><input className="theme-choice-input" type="radio" name="theme" value="rose-garden" defaultChecked={experience.theme === "rose-garden"}/><span>♡</span><strong>ROSE GARDEN</strong><small>Blush · pink · warm champagne</small></label>
            <label className={`theme-swatch theme-star ${experience.theme === "starlight" ? "selected" : ""}`}><input className="theme-choice-input" type="radio" name="theme" value="starlight" defaultChecked={experience.theme === "starlight"}/><span>☾</span><strong>STARLIGHT DREAM</strong><small>Indigo · lavender · silver glow</small></label>
            <label className={`theme-swatch theme-lavender ${experience.theme === "lavender-dream" ? "selected" : ""}`}><input className="theme-choice-input" type="radio" name="theme" value="lavender-dream" defaultChecked={experience.theme === "lavender-dream"}/><span>✿</span><strong>LAVENDER DREAM</strong><small>Soft violet · lilac · moonlight</small></label>
            <label className={`theme-swatch theme-aurora ${experience.theme === "aurora" ? "selected" : ""}`}><input className="theme-choice-input" type="radio" name="theme" value="aurora" defaultChecked={experience.theme === "aurora"}/><span>✧</span><strong>AURORA GLOW</strong><small>Teal · midnight blue · northern lights</small></label>
            <label className={`theme-swatch theme-golden ${experience.theme === "golden-hour" ? "selected" : ""}`}><input className="theme-choice-input" type="radio" name="theme" value="golden-hour" defaultChecked={experience.theme === "golden-hour"}/><span>☼</span><strong>GOLDEN HOUR</strong><small>Warm amber · rose · candlelight</small></label>
          </fieldset>
          <div className="studio-grid two">
            <Field label="Experience title"><input name="title" required maxLength={100} defaultValue={experience.title}/></Field>

            <div className="wide"><Field label="The first words they’ll read"><textarea name="welcomeMessage" rows={3} maxLength={500} defaultValue={welcomeFrom(config)} placeholder="A little universe, made just for you…"/></Field></div>
            <div className="wide balloon-message-editor"><div className="section-picker-heading"><div><h3>Little things you love about them</h3><p>These messages belong only to the balloon surprises. They do not pull from memories or letters.</p></div><span className="soft-count">BALLOON NOTES</span></div><div className="studio-grid two">{balloonMessageDefaults.map((fallback,index)=><Field key={index} label={`Balloon ${index+1} · Personal note`}><textarea name="balloonMessages" rows={3} maxLength={500} defaultValue={savedBalloonMessages[index] ?? fallback} placeholder="Write a thoughtful point about them…"/></Field>)}</div></div>
          </div>
          <div className="section-picker-heading"><div><h3>Choose their chapters</h3><p>Turn sections on or off for this experience. Each surprise has its own screen.</p></div><span className="soft-count">07 CHAPTERS</span></div>
          <div className="chapter-grid">
            {birthdaySections.map((section, index) => <label className="chapter-toggle" key={section.id}>
              <input type="checkbox" name="sections" value={section.id} defaultChecked={sectionEnabled(config, section.id)}/>
              <span className="chapter-check"><Check size={13}/></span>
              <span className="chapter-number">0{index + 1}</span>
              <span className="chapter-copy"><strong>{section.title}</strong><small>{section.description}</small></span>
            </label>)}
          </div>
          <div className="panel-footer"><span>Save your changes, preview privately, then publish when ready.</span><div className="flex flex-wrap items-center gap-2"><Link href={`/birthday/${experience.slug}?preview=1`} className="soft-button"><Eye size={14}/> PRIVATE PREVIEW</Link><button className="magical-cta" type="submit"><Save size={15}/> SAVE EXPERIENCE</button></div></div>
          <div className="publish-strip"><div><strong>Ready to let them in?</strong><small>Publishing makes the recipient link available without showing your creator studio.</small></div><button className="publish-button" type="submit" formAction={publishExperience}><Sparkles size={15}/> {experience.status === "PUBLISHED" ? "PUBLISH UPDATES" : "PUBLISH UNIVERSE"}</button></div>
        </form>

        <section className="studio-panel" id="memories">
          <div className="panel-heading"><div className="panel-icon"><ImagePlus size={19}/></div><div><p className="eyebrow">02 · MEMORY MUSEUM</p><h2>Little moments, kept forever</h2><p>Add the stories and captions that make the memories meaningful.</p></div></div>
          <div className="content-columns">
            <form action={addMemory} className="editor-form"><input type="hidden" name="experienceId" value={experience.id}/><Field label="Memory title"><input name="title" required placeholder="That day we laughed for hours…" maxLength={120}/></Field><Field label="A little description"><textarea name="description" rows={3} placeholder="What made this moment special?" maxLength={1000}/></Field><Field label="When did it happen? (optional)"><input name="happenedAt" type="date"/></Field><button className="soft-button" type="submit"><Plus size={15}/> ADD MEMORY</button></form>
            <div className="saved-list">{experience.memories.length ? experience.memories.map(memory => <article className="saved-item memory-saved-item" key={memory.id}><div className="saved-item-symbol">♡</div><div className="saved-item-copy"><strong>{memory.title}</strong><p>{memory.description || "A memory waiting to be revisited."}</p>{memory.happenedAt && <small>{memory.happenedAt.toLocaleDateString()}</small>}<details className="memory-edit"><summary><span>✎ EDIT LITTLE MOMENT</span></summary><form action={updateMemory} className="memory-edit-form"><input type="hidden" name="experienceId" value={experience.id}/><input type="hidden" name="memoryId" value={memory.id}/><Field label="Memory title"><input name="title" required maxLength={120} defaultValue={memory.title}/></Field><Field label="Description"><textarea name="description" rows={3} maxLength={1000} defaultValue={memory.description ?? ""}/></Field><Field label="Date"><input name="happenedAt" type="date" defaultValue={memory.happenedAt ? memory.happenedAt.toISOString().slice(0,10) : ""}/></Field><button className="soft-button" type="submit"><Save size={14}/> SAVE CHANGES</button></form></details></div><DeleteButton experienceId={experience.id} itemId={memory.id} kind="memory"/></article>) : <div className="empty-note"><ImagePlus size={22}/><span>Your memory museum is waiting for its first story.</span></div>}</div>
          </div>
          <div className="memory-media-studio"><h3>Bring the memories to life</h3><p>Upload the actual photos and videos that belong in this little universe.</p><MemoryMediaUpload experienceId={experience.id} userId={user.id}/><div className="media-thumb-grid">{experience.media.map(asset=>{const url=mediaUrlById.get(asset.id) || "";return <article className="media-thumb" key={asset.id}>{asset.type==="VIDEO"?<video src={url} controls preload="metadata"/>:<img src={url} alt={asset.caption||"Birthday memory"} loading="lazy"/>}<form action={updateMediaCaption} className="media-caption-edit"><input type="hidden" name="experienceId" value={experience.id}/><input type="hidden" name="mediaId" value={asset.id}/><input name="caption" maxLength={500} defaultValue={asset.caption||""} placeholder="Add a caption"/><button className="mini-save" type="submit">SAVE</button></form><MediaDeleteForm experienceId={experience.id} mediaId={asset.id}/></article>})}</div></div>
        </section>

        <section className="studio-panel" id="letters">
          <div className="panel-heading"><div className="panel-icon"><BookHeart size={19}/></div><div><p className="eyebrow">03 · LETTERS FROM THE HEART</p><h2>Words they can keep</h2><p>Write personal notes and optionally choose when each one should open.</p></div></div>
          <div className="content-columns">
            <LetterCreateForm experienceId={experience.id}/>
            <div className="saved-list">{experience.letters.length ? experience.letters.map(letter => <article className="saved-item letter-item" key={letter.id}><div className="saved-item-symbol">✉</div><div className="saved-item-copy"><strong>{letter.title}</strong><p>{letter.body}</p>{letter.revealAt && <small><CalendarDays size={12}/> Opens {letter.revealAt.toLocaleDateString()}</small>}<details className="memory-edit"><summary><span>✎ EDIT LETTER</span></summary><form action={updateLetter} className="memory-edit-form"><input type="hidden" name="experienceId" value={experience.id}/><input type="hidden" name="letterId" value={letter.id}/><Field label="Letter title"><input name="title" required maxLength={120} defaultValue={letter.title}/></Field><Field label="Your letter"><textarea name="body" required rows={7} maxLength={10000} defaultValue={letter.body}/></Field><Field label="Reveal on (optional)"><input name="revealAt" type="date" defaultValue={letter.revealAt ? letter.revealAt.toISOString().slice(0,10) : ""}/></Field><button className="soft-button" type="submit"><Save size={14}/> SAVE LETTER</button></form></details></div><DeleteButton experienceId={experience.id} itemId={letter.id} kind="letter"/></article>) : <div className="empty-note"><BookHeart size={22}/><span>No letters yet. The first one can be yours.</span></div>}</div>
          </div>
        </section>

        <section className="studio-panel" id="music">
          <div className="panel-heading"><div className="panel-icon"><Music2 size={19}/></div><div><p className="eyebrow">04 · THEIR SOUNDTRACK</p><h2>A song that feels like them</h2><p>Add a music link and choose one entrance track. Playback will respect the recipient’s choice to press play.</p></div></div>
          <div className="soundtrack-editor-layout">
            <SongUploadForm experienceId={experience.id} userId={user.id}/>
            <div className="saved-list soundtrack-saved-list">{experience.songs.length ? experience.songs.map((song, index) => { const clip = musicClips[song.id] && typeof musicClips[song.id] === "object" ? musicClips[song.id] as { start?: number; end?: number } : {}; return <article className="saved-item song-saved-item" key={song.id}><div className="saved-item-symbol"><AudioLines size={18}/></div><div className="saved-item-copy"><strong>{song.title}</strong><p>{song.isEntrance ? "ENTRANCE SONG" : `TRACK ${String(index + 1).padStart(2, "0")}`}</p><SongClipEditor experienceId={experience.id} songId={song.id} sourceUrl={songUrlById.get(song.id) || ""} title={song.title} initialStart={Number(clip.start ?? 0)} initialEnd={Number(clip.end ?? 30)}/></div><div className="song-item-actions"><div className="song-order-controls"><form action={moveFavouriteSong}><input type="hidden" name="experienceId" value={experience.id}/><input type="hidden" name="songId" value={song.id}/><input type="hidden" name="direction" value="up"/><button type="submit" aria-label={`Move ${song.title} up`} title="Move up" disabled={index===0}>↑</button></form><form action={moveFavouriteSong}><input type="hidden" name="experienceId" value={experience.id}/><input type="hidden" name="songId" value={song.id}/><input type="hidden" name="direction" value="down"/><button type="submit" aria-label={`Move ${song.title} down`} title="Move down" disabled={index===experience.songs.length-1}>↓</button></form></div><DeleteButton experienceId={experience.id} itemId={song.id} kind="song"/></div></article>}) : <div className="empty-note"><Music2 size={22}/><span>Your soundtrack will appear here after you add its first song.</span></div>}</div>
          </div>
          <div className="future-note"><AudioLines size={16}/> Preview the excerpt, choose its start and end points, and save the exact part that should play. The recipient player stays inside the birthday experience.</div>
        </section>

        <section className="studio-panel" id="recipient-feedback">
          <div className="panel-heading"><div className="panel-icon"><Heart size={19}/></div><div><p className="eyebrow">05 · THEIR LITTLE NOTE BACK</p><h2>Recipient feedback</h2><p>Messages shared by people who opened this birthday experience.</p></div></div>
          {experience.feedback.length ? <div className="recipient-feedback-list">{experience.feedback.map(item => <article className="recipient-feedback-item" key={item.id}><div className="recipient-feedback-rating" aria-label={`${item.rating} out of 5 stars`}>{"★".repeat(item.rating)}{"☆".repeat(5-item.rating)}</div><p>{item.message}</p><small>{item.createdAt.toLocaleString()}</small></article>)}</div> : <div className="empty-note"><Heart size={22}/><span>No notes yet. Their response will appear here after they finish the surprise.</span></div>}
        </section>

        <footer className="studio-bottom"><Heart size={13} fill="currentColor"/> Made with care, one detail at a time. <Link href="/dashboard">Return to your creator realm <ChevronRight size={13}/></Link></footer>
      </div>
    </main>
  );
}
