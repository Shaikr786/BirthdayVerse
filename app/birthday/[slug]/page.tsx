import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { prisma } from "@/lib/prisma";
import { birthdaySections } from "@/lib/sections";
import { hasRecipientAccess } from "@/lib/recipient-access";
import { signedStorageUrl } from "@/lib/supabase/admin";
import RecipientJourney from "@/components/RecipientJourney";
import RecipientUnlockForm from "@/components/RecipientUnlockForm";

export const dynamic = "force-dynamic";
export const revalidate = 0;
type Props = { params: Promise<{ slug: string }>; searchParams: Promise<{ preview?: string }> };
function enabled(config: unknown, id: string) {
  if (!config || typeof config !== "object") return true;
  const value = (config as Record<string, unknown>)[id];
  return typeof value === "boolean" ? value : true;
}
function welcome(config: unknown) {
  if (!config || typeof config !== "object") return "A little universe, made just for you.";
  const value = (config as Record<string, unknown>).welcomeMessage;
  return typeof value === "string" && value.trim() ? value : "A little universe, made just for you.";
}

export default async function BirthdayUniversePage({ params, searchParams }: Props) {
  const { slug } = await params;
  const query = await searchParams;
  const gateRecord = await prisma.birthdayExperience.findUnique({
    where: { slug },
    select: { id: true, slug: true, ownerId: true, status: true, pinHash: true, accessVersion: true, accessEnabled: true }
  });
  if (!gateRecord) notFound();

  let creatorPreview = false;
  if (query.preview === "1") {
    const supabase = await createClient();
    const { data: { user } } = await supabase.auth.getUser();
    if (!user || user.id !== gateRecord.ownerId) notFound();
    creatorPreview = true;
  } else {
    if (gateRecord.status !== "PUBLISHED" || !gateRecord.pinHash || !gateRecord.accessEnabled) notFound();
    if (!(await hasRecipientAccess(slug, gateRecord.accessVersion))) return <RecipientUnlockForm slug={slug}/>;
  }

  // No letters, memories, media metadata or song URLs are queried until the
  // recipient session has been verified (or the signed-in owner previewed it).
  const experience = await prisma.birthdayExperience.findUnique({
    where: { id: gateRecord.id },
    include: {
      recipient: true,
      memories: { orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }] },
      letters: { orderBy: { createdAt: "asc" } },
      songs: { orderBy: [{ isEntrance: "desc" }, { sortOrder: "asc" }] },
      media: { orderBy: { sortOrder: "asc" } }
    }
  });
  if (!experience) notFound();

  const config = experience.sectionConfig && typeof experience.sectionConfig === "object" ? experience.sectionConfig as Record<string, unknown> : {};
  const musicClips = config.musicClips && typeof config.musicClips === "object" ? config.musicClips as Record<string, { start?: number; end?: number }> : {};
  const recipientName = experience.recipient?.nickname || experience.recipient?.displayName || "you";
  const chapters = birthdaySections.filter(section => enabled(experience.sectionConfig, section.id));
  const balloonMessagesValue = config.balloonMessages;
  const balloonMessages = Array.isArray(balloonMessagesValue)
    ? balloonMessagesValue.filter((message): message is string => typeof message === "string" && message.trim().length > 0).slice(0, 12)
    : [];

  const [privateMedia, privateSongs] = await Promise.all([
    Promise.all(experience.media.map(async item => ({ id: item.id, type: item.type as "IMAGE" | "VIDEO", url: await signedStorageUrl("birthday-media", item.storageKey), resourceUrl: `/birthday/${slug}/resource/${item.id}`, caption: item.caption }))),
    Promise.all(experience.songs.map(async song => ({ id: song.id, title: song.title, artist: song.artist, sourceUrl: await signedStorageUrl("birthday-audio", song.sourceUrl), resourceUrl: `/birthday/${slug}/resource/${song.id}`, isEntrance: song.isEntrance })))
  ]);

  return <>
    {creatorPreview && <div className="fixed left-1/2 top-3 z-[100] w-[min(92vw,720px)] -translate-x-1/2 rounded-2xl border border-amber-200/30 bg-[#21152b]/95 px-5 py-3 text-center text-sm text-rose-50 shadow-2xl backdrop-blur-xl">
      <strong className="block tracking-[.12em] text-amber-100">CREATOR PREVIEW — PASSWORD GATE BYPASSED</strong>
      <span className="mt-1 block text-xs leading-5 text-rose-100/75">You are signed in as the creator, so this preview opens directly. The recipient must use the private link from Studio without <code>?preview=1</code> and enter the password you share separately.</span>
      <a className="mt-2 inline-block text-xs font-semibold underline underline-offset-4" href={`/studio/${experience.id}`}>Return to Studio and copy the private recipient link</a>
    </div>}
    <RecipientJourney
      experience={{ id: experience.id, slug: experience.slug, title: experience.title, theme: experience.theme, status: experience.status }}
      recipientName={recipientName}
      welcomeMessage={welcome(experience.sectionConfig)}
      balloonMessages={balloonMessages}
      memories={experience.memories.map(memory => ({ id: memory.id, title: memory.title, description: memory.description, happenedAt: memory.happenedAt?.toISOString() ?? null }))}
      letters={experience.letters.map(letter => ({ id: letter.id, title: letter.title, body: letter.body, revealAt: letter.revealAt?.toISOString() ?? null }))}
      songs={privateSongs}
      media={privateMedia}
      chapters={chapters.map(chapter => ({ id: chapter.id, title: chapter.title, description: chapter.description }))}
      musicClips={musicClips}
      creatorPreview={creatorPreview}
      studioUrl={`/studio/${experience.id}`}
    />
  </>;
}
