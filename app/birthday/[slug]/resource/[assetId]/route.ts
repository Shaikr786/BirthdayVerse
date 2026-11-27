import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { prisma } from "@/lib/prisma";
import { hasRecipientAccess } from "@/lib/recipient-access";
import { signedStorageUrl } from "@/lib/supabase/admin";

export const dynamic = "force-dynamic";
export const revalidate = 0;

type RouteProps = { params: Promise<{ slug: string; assetId: string }> };

export async function GET(_request: Request, { params }: RouteProps) {
  const { slug, assetId } = await params;
  const experience = await prisma.birthdayExperience.findUnique({
    where: { slug },
    select: { id: true, ownerId: true, status: true, pinHash: true, accessVersion: true, accessEnabled: true }
  });
  if (!experience) return new NextResponse("Not found", { status: 404 });

  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  const isOwner = !!user && user.id === experience.ownerId;
  const recipientAllowed = experience.status === "PUBLISHED"
    && !!experience.pinHash
    && experience.accessEnabled
    && await hasRecipientAccess(slug, experience.accessVersion);
  if (!isOwner && !recipientAllowed) return new NextResponse("Not found", { status: 404 });

  const [media, song] = await Promise.all([
    prisma.mediaAsset.findFirst({ where: { id: assetId, experienceId: experience.id }, select: { storageKey: true } }),
    prisma.favouriteSong.findFirst({ where: { id: assetId, experienceId: experience.id }, select: { sourceUrl: true } })
  ]);
  if (!media && !song) return new NextResponse("Not found", { status: 404 });

  try {
    const url = media
      ? await signedStorageUrl("birthday-media", media.storageKey, 60)
      : await signedStorageUrl("birthday-audio", song!.sourceUrl, 60);
    return NextResponse.redirect(url, { status: 307 });
  } catch {
    return new NextResponse("This private resource is temporarily unavailable.", { status: 503 });
  }
}
