"use client";

import { useState } from "react";
import Link from "next/link";
import { createClient } from "@/lib/supabase/client";

export default function RegisterForm() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault(); setBusy(true); setError(""); setMessage("");
    const supabase = createClient();
    const { error } = await supabase.auth.signUp({
      email, password,
      options: { emailRedirectTo: `${window.location.origin}/auth/callback?next=/dashboard` }
    });
    setBusy(false);
    if (error) { setError(error.message); return; }
    setMessage("Check your email for the confirmation link. Once confirmed, your creator realm will be ready.");
  }

  return <form onSubmit={submit} className="mx-auto w-full max-w-md space-y-5 rounded-3xl border border-rose-100/15 bg-[#24142b]/75 p-7 shadow-2xl backdrop-blur-xl">
    <div><p className="eyebrow">YOUR STORY STARTS HERE</p><h1 className="mt-3 text-3xl">Create your realm.</h1><p className="mt-2 text-sm text-white/55">Your account is private. Your birthday experiences belong to you.</p></div>
    <label className="block text-left text-sm text-rose-100/80">Email<input required type="email" autoComplete="email" value={email} onChange={e=>setEmail(e.target.value)} className="mt-2 w-full rounded-xl border border-rose-100/20 bg-black/20 px-4 py-3 text-white outline-none focus:border-rose-200"/></label>
    <label className="block text-left text-sm text-rose-100/80">Password<input required minLength={8} type="password" autoComplete="new-password" value={password} onChange={e=>setPassword(e.target.value)} className="mt-2 w-full rounded-xl border border-rose-100/20 bg-black/20 px-4 py-3 text-white outline-none focus:border-rose-200"/><span className="mt-1 block text-xs text-white/40">Use at least 8 characters.</span></label>
    {error && <p role="alert" className="text-sm text-rose-300">{error}</p>}
    {message && <p role="status" className="rounded-xl border border-emerald-200/20 bg-emerald-200/10 p-3 text-sm text-emerald-100">{message}</p>}
    <button disabled={busy} className="magical-cta w-full justify-center disabled:opacity-50">{busy ? "PREPARING YOUR REALM…" : "CREATE ACCOUNT ✦"}</button>
    <p className="text-center text-sm text-white/55">Already have an account? <Link className="text-rose-200 underline" href="/login">Sign in</Link></p>
  </form>;
}
