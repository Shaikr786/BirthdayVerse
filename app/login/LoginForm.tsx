
"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";

export default function LoginForm() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setError("");

    const supabase = createClient();
    const { error } = await supabase.auth.signInWithPassword({
      email,
      password,
    });

    setBusy(false);

    if (error) {
      setError(error.message);
      return;
    }

    router.push("/dashboard");
    router.refresh();
  }

  return (
    <form
      onSubmit={submit}
      className="mx-auto w-full max-w-md space-y-5 rounded-3xl border border-rose-100/15 bg-[#24142b]/75 p-7 shadow-2xl backdrop-blur-xl"
    >
      <div>
        <p className="eyebrow">WELCOME BACK</p>
        <h1 className="mt-3 text-3xl">Return to your realm.</h1>
        <p className="mt-2 text-sm text-white/55">
          Sign in to continue creating your private birthday worlds.
        </p>
      </div>

      <label className="block text-left text-sm text-rose-100/80">
        Email
        <input
          required
          type="email"
          autoComplete="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          className="mt-2 w-full rounded-xl border border-rose-100/20 bg-black/20 px-4 py-3 text-white outline-none focus:border-rose-200"
        />
      </label>

      <div>
        <label className="block text-left text-sm text-rose-100/80">
          Password
          <input
            required
            type="password"
            autoComplete="current-password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="mt-2 w-full rounded-xl border border-rose-100/20 bg-black/20 px-4 py-3 text-white outline-none focus:border-rose-200"
          />
        </label>

        <div className="mt-2 text-right">
          <Link
            href="/forgot-password"
            className="text-sm text-rose-200 underline underline-offset-4 hover:text-rose-100"
          >
            Forgot Password?
          </Link>
        </div>
      </div>

      {error && (
        <p role="alert" className="text-sm text-rose-300">
          {error}
        </p>
      )}

      <button
        disabled={busy}
        className="magical-cta w-full justify-center disabled:opacity-50"
      >
        {busy ? "OPENING YOUR REALM…" : "SIGN IN ✦"}
      </button>

      <p className="text-center text-sm text-white/55">
        New here?{" "}
        <Link className="text-rose-200 underline" href="/register">
          Create an account
        </Link>
      </p>
    </form>
  );
}
