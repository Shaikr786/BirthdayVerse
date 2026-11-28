
"use client";

import { useState } from "react";
import Link from "next/link";
import { createClient } from "@/lib/supabase/client";

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState("");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setMessage("");
    setError("");

    const supabase = createClient();

    const { error } = await supabase.auth.resetPasswordForEmail(email, {
      redirectTo: `${window.location.origin}/reset-password`,
    });

    setBusy(false);

    if (error) {
      setError(error.message);
      return;
    }

    setMessage(
      "If an account exists for this email, you will receive a password reset link."
    );
  }

  return (
    <main className="universe min-h-screen px-5 py-8">
      <div className="mx-auto max-w-5xl">
        <Link href="/" className="universe-logo">
          ♡ BIRTHDAYVERSE
        </Link>

        <div className="py-20">
          <form
            onSubmit={handleSubmit}
            className="mx-auto w-full max-w-md space-y-5 rounded-3xl border border-rose-100/15 bg-[#24142b]/75 p-7 shadow-2xl backdrop-blur-xl"
          >
            <div>
              <p className="eyebrow">ACCOUNT RECOVERY</p>
              <h1 className="mt-3 text-3xl">Forgot your password?</h1>
              <p className="mt-2 text-sm text-white/55">
                Enter your registered email address and we&apos;ll send you a
                password reset link.
              </p>
            </div>

            <label className="block text-left text-sm text-rose-100/80">
              Email
              <input
                required
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="mt-2 w-full rounded-xl border border-rose-100/20 bg-black/20 px-4 py-3 text-white outline-none focus:border-rose-200"
              />
            </label>

            {message && (
              <p role="status" className="text-sm text-green-300">
                {message}
              </p>
            )}

            {error && (
              <p role="alert" className="text-sm text-rose-300">
                {error}
              </p>
            )}

            <button
              disabled={busy}
              className="magical-cta w-full justify-center disabled:opacity-50"
            >
              {busy ? "SENDING LINK…" : "SEND RESET LINK ✦"}
            </button>

            <p className="text-center text-sm text-white/55">
              Remembered your password?{" "}
              <Link href="/login" className="text-rose-200 underline">
                Sign in
              </Link>
            </p>
          </form>
        </div>
      </div>
    </main>
  );
}
