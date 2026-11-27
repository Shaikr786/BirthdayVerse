import Link from "next/link";
import { redirect } from "next/navigation";
import { Music2, Video, ShieldCheck, Heart, WandSparkles, Plus, LogOut } from "lucide-react";
import { birthdaySections } from "@/lib/sections";
import { createClient } from "@/lib/supabase/server";
import { prisma } from "@/lib/prisma";
import { createBirthdayExperience, createPersonProfile, signOut } from "@/app/actions";

export const dynamic = "force-dynamic";

export default async function DashboardPage() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  await prisma.user.upsert({
    where: { id: user.id },
    update: { email: user.email ?? "" },
    create: { id: user.id, email: user.email ?? "" }
  });

  const profiles = await prisma.personProfile.findMany({
    where: { ownerId: user.id },
    orderBy: { createdAt: "desc" },
    include: { experiences: { orderBy: { createdAt: "desc" } } }
  });

  return (
    <main className="universe page-scroll min-h-screen px-6 py-10">
      <div className="mx-auto max-w-5xl">
        <div className="flex items-center justify-between gap-4"><Link href="/" className="universe-logo">♡ BIRTHDAYVERSE</Link><form action={signOut}><button className="nav-link inline-flex items-center gap-2"><LogOut size={14}/> SIGN OUT</button></form></div>
        <div className="py-14 text-center"><p className="eyebrow">THE CREATOR&apos;S REALM</p><h1 className="universe-title mt-5 text-5xl">Create a world <span>for someone wonderful.</span></h1><p className="universe-subtitle">Signed in as {user.email}. Your profiles and experiences are private to your account.</p></div>

        <section className="border-y border-rose-100/15 py-9">
          <div className="flex flex-wrap items-center justify-between gap-3"><div><h2 className="text-2xl">Your people</h2><p className="mt-1 text-sm text-white/50">Each profile keeps its own birthday details and experiences.</p></div><span className="text-xs text-rose-200/60">{profiles.length} PROFILE{profiles.length === 1 ? "" : "S"}</span></div>
          <form action={createPersonProfile} className="mt-6 grid gap-3 rounded-2xl border border-rose-100/15 bg-white/[.035] p-5 md:grid-cols-2">
            <p className="md:col-span-2 text-sm font-medium text-rose-100"><Plus className="mr-2 inline" size={15}/> Add a person profile</p>
            <input name="displayName" required maxLength={80} placeholder="Name (required)" className="rounded-xl border border-rose-100/15 bg-black/20 px-4 py-3 text-sm outline-none focus:border-rose-200"/>
            <input name="nickname" maxLength={80} placeholder="Nickname (optional)" className="rounded-xl border border-rose-100/15 bg-black/20 px-4 py-3 text-sm outline-none focus:border-rose-200"/>
            <input name="birthday" type="date" aria-label="Birthday" className="rounded-xl border border-rose-100/15 bg-black/20 px-4 py-3 text-sm text-white/75 outline-none focus:border-rose-200"/>
            <input name="interests" placeholder="Interests, comma separated" className="rounded-xl border border-rose-100/15 bg-black/20 px-4 py-3 text-sm outline-none focus:border-rose-200"/>
            <button className="magical-cta justify-center md:col-span-2"><Heart size={15}/> SAVE PRIVATE PROFILE</button>
          </form>

          <div className="mt-6 space-y-5">
            {profiles.length === 0 && <p className="py-8 text-center text-sm text-white/45">Your story starts with the first person you add above. ✦</p>}
            {profiles.map(profile => <article key={profile.id} className="border-b border-rose-100/10 pb-6">
              <div className="flex flex-wrap items-center justify-between gap-3"><div><h3 className="text-xl">{profile.displayName}{profile.nickname ? <span className="ml-2 text-sm text-rose-200/60">“{profile.nickname}”</span> : null}</h3><p className="mt-1 text-xs text-white/45">{profile.birthday ? `Birthday: ${profile.birthday.toLocaleDateString()}` : "Birthday not set"} · {profile.interests.length ? profile.interests.join(", ") : "No interests added"}</p></div><span className="text-xs text-rose-200/60">{profile.experiences.length} EXPERIENCE{profile.experiences.length === 1 ? "" : "S"}</span></div>
              <form action={createBirthdayExperience} className="mt-4 flex flex-wrap gap-2">
                <input type="hidden" name="profileId" value={profile.id}/>
                <input name="title" required maxLength={100} placeholder={`e.g. ${profile.displayName}'s birthday surprise`} className="min-w-[230px] flex-1 rounded-xl border border-rose-100/15 bg-black/20 px-4 py-3 text-sm outline-none focus:border-rose-200"/>
                <button className="magical-cta"><WandSparkles size={15}/> CREATE EXPERIENCE</button>
              </form>
              {profile.experiences.map(experience => <div key={experience.id} className="experience-row mt-3 flex items-center justify-between gap-3 rounded-xl bg-white/[.035] px-4 py-3 text-sm"><span className="min-w-0"><strong className="block">{experience.title}</strong><small className="text-xs text-white/45">{experience.status} · Open the studio to customize this world</small></span><Link href={`/studio/${experience.id}`} className="studio-open-link">OPEN STUDIO <span>↗</span></Link></div>)}
            </article>)}
          </div>
        </section>

        <div className="grid gap-8 border-b border-rose-100/15 py-9 md:grid-cols-3">
          <div className="text-center"><ShieldCheck className="mx-auto text-rose-200" size={25}/><h2 className="mt-3">Private memories</h2><p className="mt-2 text-sm leading-6 text-white/50">Owner checks are applied to profile and experience creation.</p></div>
          <div className="text-center"><Music2 className="mx-auto text-rose-200" size={25}/><h2 className="mt-3">Their soundtrack</h2><p className="mt-2 text-sm leading-6 text-white/50">Save favourite-song links and choose an entrance track in each Experience Studio.</p></div>
          <div className="text-center"><Video className="mx-auto text-rose-200" size={25}/><h2 className="mt-3">Real memories</h2><p className="mt-2 text-sm leading-6 text-white/50">Private photo, video and voice uploads are the next storage milestone.</p></div>
        </div>
        <section className="py-12"><p className="eyebrow text-center">THE SIX CHAPTERS</p><div className="mt-8 space-y-0">{birthdaySections.map((section, index) => <div key={section.id} className="flex items-baseline gap-5 border-b border-rose-100/10 py-5"><span className="text-sm text-rose-200/65">0{index + 1}</span><div><h3 className="text-xl">{section.title}</h3><p className="mt-1 text-sm text-white/45">{section.description}</p></div></div>)}</div></section>
        <p className="pb-8 text-center text-xs text-rose-100/40"><Heart className="mr-1 inline" size={12} fill="currentColor"/> Made to make someone feel loved.</p>
      </div>
    </main>
  );
}
