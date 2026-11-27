"use server";

import { redirect } from "next/navigation";
import { cookies, headers } from "next/headers";
import { revalidatePath } from "next/cache";
import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { createClient } from "@/lib/supabase/server";
import { createRecipientSession, hashRateLimitIdentity, hashRecipientPassword, recipientCookieName, recipientCookieOptions, verifyRecipientPassword, hasRecipientAccess } from "@/lib/recipient-access";

async function requireUser() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");
  return user;
}

async function ownedExperience(experienceId: string, ownerId: string) {
  return prisma.birthdayExperience.findFirst({
    where: { id: experienceId, ownerId },
    select: { id: true, slug: true, sectionConfig: true }
  });
}

export async function signOut() {
  const supabase = await createClient();
  await supabase.auth.signOut();
  redirect("/");
}

export async function createPersonProfile(formData: FormData) {
  const user = await requireUser();
  const displayName = String(formData.get("displayName") ?? "").trim();
  const nickname = String(formData.get("nickname") ?? "").trim();
  const birthdayValue = String(formData.get("birthday") ?? "").trim();
  const interests = String(formData.get("interests") ?? "")
    .split(",").map(value => value.trim()).filter(Boolean).slice(0, 20);

  if (displayName.length < 1 || displayName.length > 80) throw new Error("Please enter a name between 1 and 80 characters.");
  const birthday = birthdayValue ? new Date(`${birthdayValue}T12:00:00.000Z`) : null;
  if (birthday && Number.isNaN(birthday.getTime())) throw new Error("Please enter a valid birthday.");

  await prisma.user.upsert({
    where: { id: user.id },
    update: { email: user.email ?? "" },
    create: { id: user.id, email: user.email ?? "" }
  });
  await prisma.personProfile.create({
    data: { ownerId: user.id, displayName, nickname: nickname || null, birthday, interests }
  });
  revalidatePath("/dashboard");
  redirect("/dashboard?created=1");
}

export async function createBirthdayExperience(formData: FormData) {
  const user = await requireUser();
  const profileId = String(formData.get("profileId") ?? "");
  const title = String(formData.get("title") ?? "").trim();
  if (!profileId || !title || title.length > 100) throw new Error("Please provide a profile and experience title.");
  const profile = await prisma.personProfile.findFirst({ where: { id: profileId, ownerId: user.id }, select: { id: true, displayName: true } });
  if (!profile) throw new Error("That profile is not available in your account.");

  const namePart = profile.displayName.toLowerCase().normalize("NFKD").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 32) || "birthday-star";
  const slug = `${namePart}-${crypto.randomUUID().slice(0, 8)}`;
  const experience = await prisma.birthdayExperience.create({
    data: {
      slug, ownerId: user.id, recipientId: profile.id, title,
      sectionConfig: {
        welcomeMessage: "A little universe, made just for you.",
        "grand-entrance": true, "balloon-surprises": true, "memory-museum": true, letters: true,
        celebration: true, "personal-games": true, "final-surprise": true,
        balloonMessages: ["You make ordinary days feel brighter.", "Your kindness leaves a little sparkle everywhere.", "May this year bring you the happiness you give others.", "Never forget how deeply loved you are."]
      } as Prisma.InputJsonValue
    }
  });
  revalidatePath("/dashboard");
  redirect(`/studio/${experience.id}`);
}

export async function saveExperienceSettings(formData: FormData) {
  const user = await requireUser();
  const experienceId = String(formData.get("experienceId") ?? "");
  const existing = await ownedExperience(experienceId, user.id);
  if (!existing) throw new Error("Experience not found.");

  const title = String(formData.get("title") ?? "").trim();
  const welcomeMessage = String(formData.get("welcomeMessage") ?? "").trim();
  const theme = String(formData.get("theme") ?? "cinematic");
  if (!title || title.length > 100) throw new Error("Please enter an experience title.");
  const allowedThemes = ["cinematic", "rose-garden", "starlight", "lavender-dream", "aurora", "golden-hour"];
  const safeTheme = allowedThemes.includes(theme) ? theme : "cinematic";
  const sectionIds = ["celebration", "grand-entrance", "balloon-surprises", "memory-museum", "letters", "personal-games", "final-surprise"];
  const enabled = new Set(formData.getAll("sections").map(String));
  const previousConfig = existing.sectionConfig;
  const preservedConfig = previousConfig && typeof previousConfig === "object" && !Array.isArray(previousConfig)
    ? previousConfig as Record<string, Prisma.InputJsonValue>
    : {};
  const balloonMessages = formData.getAll("balloonMessages").map(value => String(value).trim()).filter(Boolean).slice(0, 12);
  if (balloonMessages.some(message => message.length > 500)) throw new Error("Each balloon message must be 500 characters or fewer.");
  const sectionConfig: Record<string, Prisma.InputJsonValue> = {
    ...preservedConfig,
    ...Object.fromEntries(sectionIds.map(id => [id, enabled.has(id)])),
    welcomeMessage,
    balloonMessages: balloonMessages as Prisma.InputJsonValue
  };

  await prisma.birthdayExperience.update({
    where: { id: experienceId },
    data: { title, theme: safeTheme, sectionConfig: sectionConfig as unknown as Prisma.InputJsonValue }
  });
  revalidatePath(`/studio/${experienceId}`);
  revalidatePath("/dashboard");
  redirect(`/studio/${experienceId}?saved=1`);
}

export async function addMemory(formData: FormData) {
  const user = await requireUser();
  const experienceId = String(formData.get("experienceId") ?? "");
  if (!await ownedExperience(experienceId, user.id)) throw new Error("Experience not found.");
  const title = String(formData.get("title") ?? "").trim();
  const description = String(formData.get("description") ?? "").trim();
  const dateValue = String(formData.get("happenedAt") ?? "").trim();
  if (!title) throw new Error("A memory needs a title.");
  const happenedAt = dateValue ? new Date(`${dateValue}T12:00:00.000Z`) : null;
  if (happenedAt && Number.isNaN(happenedAt.getTime())) throw new Error("Please enter a valid memory date.");
  const count = await prisma.memory.count({ where: { experienceId } });
  await prisma.memory.create({ data: { experienceId, title, description: description || null, happenedAt, sortOrder: count } });
  revalidatePath(`/studio/${experienceId}`);
  redirect(`/studio/${experienceId}#memories`);
}

export async function updateMemory(formData: FormData) {
  const user = await requireUser();
  const experienceId = String(formData.get("experienceId") ?? "");
  const memoryId = String(formData.get("memoryId") ?? "");
  if (!await ownedExperience(experienceId, user.id)) throw new Error("Experience not found.");
  const title = String(formData.get("title") ?? "").trim();
  const description = String(formData.get("description") ?? "").trim();
  const dateValue = String(formData.get("happenedAt") ?? "").trim();
  if (!memoryId || !title || title.length > 120 || description.length > 1000) {
    throw new Error("Please provide a memory title and a description under 1,000 characters.");
  }
  const happenedAt = dateValue ? new Date(`${dateValue}T12:00:00.000Z`) : null;
  if (happenedAt && Number.isNaN(happenedAt.getTime())) throw new Error("Please enter a valid memory date.");
  await prisma.memory.updateMany({
    where: { id: memoryId, experienceId },
    data: { title, description: description || null, happenedAt }
  });
  revalidatePath(`/studio/${experienceId}`);
  revalidatePath(`/birthday/${(await ownedExperience(experienceId, user.id))?.slug ?? ""}`);
  redirect(`/studio/${experienceId}#memories`);
}


export async function addMediaAsset(formData: FormData): Promise<{ ok: boolean; error?: string }> {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { ok: false, error: "Your session has expired. Please sign in again." };
  const experienceId = String(formData.get("experienceId") ?? "");
  const storageKey = String(formData.get("storageKey") ?? "").trim();
  const type = String(formData.get("type") ?? "").trim();
  const caption = String(formData.get("caption") ?? "").trim();
  const experience = await ownedExperience(experienceId, user.id);
  if (!experience) return { ok: false, error: "Experience not found or you no longer have access." };
  if (!storageKey || !["IMAGE", "VIDEO"].includes(type)) return { ok: false, error: "Please select a photo or video." };
  if (!storageKey.startsWith(`${user.id}/${experienceId}/`)) return { ok: false, error: "Invalid media location." };
  try {
    const count = await prisma.mediaAsset.count({ where: { experienceId } });
    await prisma.mediaAsset.create({ data: { experienceId, storageKey, type: type as "IMAGE" | "VIDEO", caption: caption || null, sortOrder: count } });
    revalidatePath(`/studio/${experienceId}`);
    revalidatePath(`/birthday/${experience.slug}`);
    return { ok: true };
  } catch (error) {
    console.error("Unable to save media metadata:", error);
    return { ok: false, error: "The file uploaded, but its album entry could not be saved." };
  }
}

export async function updateMediaCaption(formData: FormData) {
  const user = await requireUser();
  const experienceId = String(formData.get("experienceId") ?? "");
  const mediaId = String(formData.get("mediaId") ?? "");
  const caption = String(formData.get("caption") ?? "").trim();
  const experience = await ownedExperience(experienceId, user.id);
  if (!experience) throw new Error("Experience not found.");
  if (!mediaId || caption.length > 500) throw new Error("Please enter a caption under 500 characters.");
  await prisma.mediaAsset.updateMany({ where: { id: mediaId, experienceId }, data: { caption: caption || null } });
  revalidatePath(`/studio/${experienceId}`);
  revalidatePath(`/birthday/${experience.slug}`);
}

export async function deleteMediaAsset(formData: FormData) {
  const user = await requireUser();
  const experienceId = String(formData.get("experienceId") ?? "");
  const mediaId = String(formData.get("mediaId") ?? "");
  const experience = await ownedExperience(experienceId, user.id);
  if (!experience) throw new Error("Experience not found.");
  const asset = await prisma.mediaAsset.findFirst({ where: { id: mediaId, experienceId }, select: { id: true, storageKey: true } });
  if (!asset) throw new Error("Media item not found.");
  const supabase = await createClient();
  const { error } = await supabase.storage.from("birthday-media").remove([asset.storageKey]);
  if (error) console.error("Storage cleanup failed while deleting media:", error.message);
  await prisma.mediaAsset.delete({ where: { id: asset.id } });
  revalidatePath(`/studio/${experienceId}`);
  revalidatePath(`/birthday/${experience.slug}`);
}

export async function addLetter(formData: FormData): Promise<{ ok: boolean; error?: string }> {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { ok: false, error: "Your session has expired. Please sign in again." };
  const experienceId = String(formData.get("experienceId") ?? "");
  const experience = await ownedExperience(experienceId, user.id);
  if (!experience) return { ok: false, error: "Experience not found or you no longer have access." };
  const title = String(formData.get("title") ?? "").trim();
  const body = String(formData.get("body") ?? "").trim();
  if (!title || !body || title.length > 120 || body.length > 10000) return { ok: false, error: "Please add a title and letter message within the allowed length." };
  const revealValue = String(formData.get("revealAt") ?? "").trim();
  const revealAt = revealValue ? new Date(`${revealValue}T12:00:00.000Z`) : null;
  if (revealAt && Number.isNaN(revealAt.getTime())) return { ok: false, error: "Please enter a valid reveal date." };
  try {
    await prisma.letter.create({ data: { experienceId, title, body, revealAt } });
    revalidatePath(`/studio/${experienceId}`);
    revalidatePath(`/birthday/${experience.slug}`);
    return { ok: true };
  } catch (error) {
    console.error("Unable to save birthday letter:", error);
    return { ok: false, error: "The letter could not be saved. Please try again." };
  }
}

export async function addFavouriteSong(formData: FormData): Promise<{ ok: boolean; error?: string }> {
  // Imperative client invocation: return a result instead of redirect(), whose
  // NEXT_REDIRECT control-flow exception can be caught and shown as an error.
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { ok: false, error: "Your session has expired. Please sign in again and retry." };
  const experienceId = String(formData.get("experienceId") ?? "");
  const experience = await ownedExperience(experienceId, user.id);
  if (!experience) return { ok: false, error: "Experience not found or you no longer have access to it." };
  const title = String(formData.get("title") ?? "").trim();
  const artist = String(formData.get("artist") ?? "").trim();
  const sourceUrl = String(formData.get("sourceUrl") ?? "").trim();
  if (!title || !sourceUrl) return { ok: false, error: "Please provide a song title and a link." };
  const isPrivateUpload = sourceUrl.startsWith(`${user.id}/${experienceId}/`) && !sourceUrl.includes("..") && !sourceUrl.startsWith("/");
  if (!isPrivateUpload) {
    let parsed: URL;
    try { parsed = new URL(sourceUrl); } catch { return { ok: false, error: "Please provide a valid HTTPS music link." }; }
    if (parsed.protocol !== "https:") return { ok: false, error: "Music links must use HTTPS." };
    if (["youtube.com", "www.youtube.com", "youtu.be", "open.spotify.com", "spotify.com"].includes(parsed.hostname.toLowerCase())) return { ok: false, error: "Please use a direct audio-file URL (MP3, M4A, WAV or OGG), not a YouTube or Spotify page." };
  }
  try {
    const isEntrance = formData.get("isEntrance") === "on";
    if (isEntrance) await prisma.favouriteSong.updateMany({ where: { experienceId }, data: { isEntrance: false } });
    const count = await prisma.favouriteSong.count({ where: { experienceId } });
    await prisma.favouriteSong.create({ data: { experienceId, title, artist: artist || null, sourceUrl, isEntrance, sortOrder: count } });
    revalidatePath(`/studio/${experienceId}`);
    revalidatePath(`/birthday/${experience.slug}`);
    return { ok: true };
  } catch (error) {
    console.error("Unable to save uploaded soundtrack metadata:", error);
    return { ok: false, error: "The audio uploaded, but its soundtrack details could not be saved. Please retry." };
  }
}


export async function moveFavouriteSong(formData: FormData) {
  const user = await requireUser();
  const experienceId = String(formData.get("experienceId") ?? "");
  const songId = String(formData.get("songId") ?? "");
  const direction = String(formData.get("direction") ?? "");
  if (!await ownedExperience(experienceId, user.id)) throw new Error("Experience not found.");
  if (direction !== "up" && direction !== "down") throw new Error("Invalid soundtrack move.");
  const songs = await prisma.favouriteSong.findMany({ where: { experienceId }, orderBy: [{ sortOrder: "asc" }, { id: "asc" }] });
  const currentIndex = songs.findIndex(song => song.id === songId);
  const targetIndex = currentIndex + (direction === "up" ? -1 : 1);
  if (currentIndex < 0 || targetIndex < 0 || targetIndex >= songs.length) return;
  const current = songs[currentIndex];
  const target = songs[targetIndex];
  await prisma.$transaction([
    prisma.favouriteSong.update({ where: { id: current.id }, data: { sortOrder: target.sortOrder } }),
    prisma.favouriteSong.update({ where: { id: target.id }, data: { sortOrder: current.sortOrder } })
  ]);
  revalidatePath(`/studio/${experienceId}`);
  const experience = await prisma.birthdayExperience.findUnique({ where: { id: experienceId }, select: { slug: true } });
  if (experience?.slug) revalidatePath(`/birthday/${experience.slug}`);
}

export async function deleteStudioItem(formData: FormData) {
  const user = await requireUser();
  const experienceId = String(formData.get("experienceId") ?? "");
  const itemId = String(formData.get("itemId") ?? "");
  const kind = String(formData.get("kind") ?? "");
  if (!await ownedExperience(experienceId, user.id)) throw new Error("Experience not found.");
  if (kind === "memory") await prisma.memory.deleteMany({ where: { id: itemId, experienceId } });
  else if (kind === "letter") await prisma.letter.deleteMany({ where: { id: itemId, experienceId } });
  else if (kind === "song") await prisma.favouriteSong.deleteMany({ where: { id: itemId, experienceId } });
  else throw new Error("Unknown item type.");
  revalidatePath(`/studio/${experienceId}`);
  redirect(`/studio/${experienceId}`);
}

export async function updateLetter(formData: FormData) {
  const user = await requireUser();
  const experienceId = String(formData.get("experienceId") ?? "");
  const letterId = String(formData.get("letterId") ?? "");
  if (!await ownedExperience(experienceId, user.id)) throw new Error("Experience not found.");
  const title = String(formData.get("title") ?? "").trim();
  const body = String(formData.get("body") ?? "").trim();
  const revealValue = String(formData.get("revealAt") ?? "").trim();
  if (!letterId || !title || !body || title.length > 120 || body.length > 10000) throw new Error("Please provide a title and letter message.");
  const revealAt = revealValue ? new Date(`${revealValue}T12:00:00.000Z`) : null;
  if (revealAt && Number.isNaN(revealAt.getTime())) throw new Error("Please enter a valid reveal date.");
  await prisma.letter.updateMany({ where: { id: letterId, experienceId }, data: { title, body, revealAt } });
  revalidatePath(`/studio/${experienceId}`);
  const experience = await ownedExperience(experienceId, user.id);
  if (experience) revalidatePath(`/birthday/${experience.slug}`);
  redirect(`/studio/${experienceId}#letters`);
}

export async function saveSongClip(formData: FormData) {
  const user = await requireUser();
  const experienceId = String(formData.get("experienceId") ?? "");
  const songId = String(formData.get("songId") ?? "");
  const start = Number(formData.get("clipStart") ?? 0);
  const end = Number(formData.get("clipEnd") ?? 30);
  const experience = await prisma.birthdayExperience.findFirst({ where: { id: experienceId, ownerId: user.id }, select: { id: true, slug: true, sectionConfig: true } });
  if (!experience) throw new Error("Experience not found.");
  const song = await prisma.favouriteSong.findFirst({ where: { id: songId, experienceId }, select: { id: true } });
  if (!song) throw new Error("Song not found.");
  if (!Number.isFinite(start) || !Number.isFinite(end) || start < 0 || end <= start || end - start > 90) throw new Error("Choose a valid music excerpt up to 90 seconds long.");
  const config = experience.sectionConfig && typeof experience.sectionConfig === "object" ? experience.sectionConfig as Record<string, unknown> : {};
  const clips = config.musicClips && typeof config.musicClips === "object" ? config.musicClips as Record<string, unknown> : {};
  await prisma.birthdayExperience.update({ where: { id: experienceId }, data: { sectionConfig: { ...config, musicClips: { ...clips, [songId]: { start, end } } } as Prisma.InputJsonValue } });
  revalidatePath(`/studio/${experienceId}`);
  revalidatePath(`/birthday/${experience.slug}`);
  redirect(`/studio/${experienceId}#music`);
}

export async function setRecipientPassword(formData: FormData) {
  const user = await requireUser();
  const experienceId = String(formData.get("experienceId") ?? "");
  const password = String(formData.get("recipientPassword") ?? "");
  if (password.length < 12 || password.length > 128) throw new Error("Use a recipient password between 12 and 128 characters.");
  const experience = await prisma.birthdayExperience.findFirst({ where: { id: experienceId, ownerId: user.id }, select: { id: true, slug: true } });
  if (!experience) throw new Error("Experience not found.");
  const pinHash = await hashRecipientPassword(password);
  await prisma.birthdayExperience.update({ where: { id: experienceId }, data: { pinHash, accessEnabled: true, accessVersion: { increment: 1 } } });
  revalidatePath(`/studio/${experienceId}`);
  revalidatePath(`/birthday/${experience.slug}`);
  redirect(`/studio/${experienceId}?accessUpdated=1`);
}

export async function revokeRecipientAccess(formData: FormData) {
  const user = await requireUser();
  const experienceId = String(formData.get("experienceId") ?? "");
  const experience = await prisma.birthdayExperience.findFirst({ where: { id: experienceId, ownerId: user.id }, select: { id: true, slug: true } });
  if (!experience) throw new Error("Experience not found.");
  await prisma.birthdayExperience.update({ where: { id: experienceId }, data: { accessEnabled: false, accessVersion: { increment: 1 } } });
  const store = await cookies();
  store.delete(recipientCookieName(experience.slug));
  revalidatePath(`/studio/${experienceId}`);
  revalidatePath(`/birthday/${experience.slug}`);
  redirect(`/studio/${experienceId}?accessRevoked=1`);
}

export async function unlockBirthdayExperience(slug: string, password: string): Promise<{ ok: boolean; error?: string }> {
  if (!slug || slug.length > 100 || !password || password.length > 128) return { ok: false, error: "That password could not unlock this birthday world." };
  const experience = await prisma.birthdayExperience.findFirst({
    where: { slug, status: "PUBLISHED", accessEnabled: true, pinHash: { not: null } },
    select: { id: true, slug: true, pinHash: true, accessVersion: true }
  });
  if (!experience?.pinHash) return { ok: false, error: "That password could not unlock this birthday world." };

  const requestHeaders = await headers();
  const forwarded = requestHeaders.get("x-forwarded-for")?.split(",")[0]?.trim();
  const ip = forwarded || requestHeaders.get("x-real-ip") || "unknown-client";
  const ipHash = hashRateLimitIdentity(ip);
  const now = new Date();
  const attempt = await prisma.recipientAccessAttempt.findUnique({ where: { experienceId_ipHash: { experienceId: experience.id, ipHash } } });
  if (attempt?.blockedUntil && attempt.blockedUntil > now) return { ok: false, error: "Too many attempts. Please try again in 15 minutes." };

  const valid = await verifyRecipientPassword(password, experience.pinHash);
  if (!valid) {
    const windowExpired = !attempt || now.getTime() - attempt.windowStartedAt.getTime() > 15 * 60 * 1000;
    const nextAttempts = windowExpired ? 1 : (attempt?.attempts ?? 0) + 1;
    const blockedUntil = nextAttempts >= 5 ? new Date(now.getTime() + 15 * 60 * 1000) : null;
    await prisma.recipientAccessAttempt.upsert({
      where: { experienceId_ipHash: { experienceId: experience.id, ipHash } },
      create: { experienceId: experience.id, ipHash, attempts: nextAttempts, windowStartedAt: now, blockedUntil },
      update: { attempts: nextAttempts, windowStartedAt: windowExpired ? now : attempt!.windowStartedAt, blockedUntil }
    });
    return { ok: false, error: blockedUntil ? "Too many attempts. Please try again in 15 minutes." : "That password could not unlock this birthday world." };
  }

  if (attempt) await prisma.recipientAccessAttempt.update({ where: { id: attempt.id }, data: { attempts: 0, windowStartedAt: now, blockedUntil: null } });
  const store = await cookies();
  store.set(recipientCookieName(experience.slug), createRecipientSession(experience.slug, experience.accessVersion), recipientCookieOptions(experience.slug));
  return { ok: true };
}

export async function publishExperience(formData: FormData) {
  const user = await requireUser();
  const experienceId = String(formData.get("experienceId") ?? "");
  const experience = await prisma.birthdayExperience.findFirst({ where: { id: experienceId, ownerId: user.id }, include: { recipient: { select: { displayName: true } } } });
  if (!experience) throw new Error("Experience not found.");
  if (!experience.pinHash || !experience.accessEnabled) throw new Error("Set or enable the recipient password in Private access before publishing.");
  const isOpaqueSlug = /^[a-f0-9]{40}$/i.test(experience.slug);
  const publicSlug = isOpaqueSlug ? experience.slug : `${crypto.randomUUID().replace(/-/g, "")}${crypto.randomUUID().slice(0, 8).replace(/-/g, "")}`;
  // The publish button submits the Studio form too; persist its current values before publishing.
  const title = String(formData.get("title") ?? experience.title).trim();
  const welcomeMessage = String(formData.get("welcomeMessage") ?? "").trim();
  const requestedTheme = String(formData.get("theme") ?? experience.theme);
  const safeTheme = ["cinematic", "rose-garden", "starlight"].includes(requestedTheme) ? requestedTheme : experience.theme;
  if (!title || title.length > 100) throw new Error("Please enter an experience title before publishing.");
  const sectionIds = ["celebration", "grand-entrance", "balloon-surprises", "memory-museum", "letters", "personal-games", "final-surprise"];
  const enabled = new Set(formData.getAll("sections").map(String));
  const previousConfig = experience.sectionConfig && typeof experience.sectionConfig === "object" && !Array.isArray(experience.sectionConfig)
    ? experience.sectionConfig as Record<string, Prisma.InputJsonValue>
    : {};
  const balloonMessages = formData.getAll("balloonMessages").map(value => String(value).trim()).filter(Boolean).slice(0, 12);
  if (balloonMessages.some(message => message.length > 500)) throw new Error("Each balloon message must be 500 characters or fewer.");
  const sectionConfig: Record<string, Prisma.InputJsonValue> = {
    ...previousConfig,
    ...Object.fromEntries(sectionIds.map(id => [id, enabled.has(id)])),
    welcomeMessage,
    balloonMessages: balloonMessages as Prisma.InputJsonValue
  };
  await prisma.birthdayExperience.update({ where: { id: experienceId }, data: { status: "PUBLISHED", slug: publicSlug, title, theme: safeTheme, sectionConfig: sectionConfig as unknown as Prisma.InputJsonValue } });
  revalidatePath(`/studio/${experienceId}`);
  revalidatePath(`/birthday/${experience.slug}`);
  revalidatePath(`/birthday/${publicSlug}`);
  redirect(`/studio/${experienceId}?published=1`);
}


export async function submitRecipientFeedback(formData: FormData): Promise<{ ok: boolean; error?: string }> {
  const experienceId = String(formData.get("experienceId") ?? "").trim();
  const rating = Number(formData.get("rating"));
  const message = String(formData.get("message") ?? "").trim();

  if (!experienceId) return { ok: false, error: "This birthday link is missing its experience details." };
  if (!Number.isInteger(rating) || rating < 1 || rating > 5) return { ok: false, error: "Please choose a rating from 1 to 5." };
  if (message.length < 3 || message.length > 1200) return { ok: false, error: "Please write a note between 3 and 1,200 characters." };

  const experience = await prisma.birthdayExperience.findFirst({
    where: { id: experienceId, status: "PUBLISHED" },
    select: { id: true }
  });
  if (!experience) return { ok: false, error: "This birthday experience is not accepting feedback." };
  const accessRecord = await prisma.birthdayExperience.findUnique({ where: { id: experienceId }, select: { slug: true, accessVersion: true, accessEnabled: true } });
  if (!accessRecord?.accessEnabled || !(await hasRecipientAccess(accessRecord.slug, accessRecord.accessVersion))) {
    return { ok: false, error: "Please unlock this birthday experience before leaving a note." };
  }

  try {
    await prisma.recipientFeedback.create({ data: { experienceId, rating, message } });
    revalidatePath(`/studio/${experienceId}`);
    return { ok: true };
  } catch (error) {
    console.error("Unable to save recipient feedback:", error);
    return { ok: false, error: "Your note could not be saved right now. Please try again." };
  }
}
