
"use client";

import { Suspense, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { createClient } from "@/lib/supabase/client";

function ResetPasswordForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const codeProcessed = useRef(false);

  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [ready, setReady] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState(false);

  useEffect(() => {
    async function verifyRecoverySession() {
      const code = searchParams.get("code");
      const supabase = createClient();

      if (code) {
        // Prevent React Strict Mode from exchanging the same code twice.
        if (codeProcessed.current) return;
        codeProcessed.current = true;

        const { error } =
          await supabase.auth.exchangeCodeForSession(code);

        if (error) {
          setError(
            "This reset link is invalid or has expired. Please request a new one."
          );
          return;
        }

        // Remove the single-use code from the browser URL.
        router.replace("/reset-password");
        setReady(true);
        return;
      }

      // Allow an already established recovery session.
      const { data, error: sessionError } =
        await supabase.auth.getSession();

      if (sessionError || !data.session) {
        setError(
          "This reset link is invalid or has expired. Please request a new one."
        );
        return;
      }

      setReady(true);
    }

    verifyRecoverySession();
  }, [searchParams, router]);

  async function handleSubmit(
    event: React.FormEvent<HTMLFormElement>
  ) {
    event.preventDefault();
    setError("");

    if (password.length < 8) {
      setError("Your password must contain at least 8 characters.");
      return;
    }

    if (password !== confirmPassword) {
      setError("Passwords do not match.");
      return;
    }

    setBusy(true);

    const supabase = createClient();

    const { error } = await supabase.auth.updateUser({
      password,
    });

    setBusy(false);

    if (error) {
      setError(error.message);
      return;
    }

    setSuccess(true);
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
              <p className="eyebrow">NEW BEGINNING</p>
              <h1 className="mt-3 text-3xl">
                Create a new password.
              </h1>
              <p className="mt-2 text-sm text-white/55">
                Choose a new password for your BirthdayVerse account.
              </p>
            </div>

            {!ready && !error && (
              <p className="text-sm text-white/70">
                Verifying your reset link…
              </p>
            )}

            {ready && !success && (
              <>
                <label className="block text-left text-sm text-rose-100/80">
                  New Password
                  <input
                    required
                    minLength={8}
                    type="password"
                    autoComplete="new-password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="mt-2 w-full rounded-xl border border-rose-100/20 bg-black/20 px-4 py-3 text-white outline-none focus:border-rose-200"
                  />
                </label>

                <label className="block text-left text-sm text-rose-100/80">
                  Confirm Password
                  <input
                    required
                    minLength={8}
                    type="password"
                    autoComplete="new-password"
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    className="mt-2 w-full rounded-xl border border-rose-100/20 bg-black/20 px-4 py-3 text-white outline-none focus:border-rose-200"
                  />
                </label>

                <button
                  disabled={busy}
                  className="magical-cta w-full justify-center disabled:opacity-50"
                >
                  {busy ? "UPDATING…" : "UPDATE PASSWORD ✦"}
                </button>
              </>
            )}

            {error && (
              <p role="alert" className="text-sm text-rose-300">
                {error}
              </p>
            )}

            {success && (
              <div className="space-y-3">
                <p className="text-sm text-green-300">
                  Your password has been updated successfully!
                </p>
                <Link
                  href="/login"
                  className="magical-cta flex w-full justify-center"
                >
                  RETURN TO SIGN IN ✦
                </Link>
              </div>
            )}
          </form>
        </div>
      </div>
    </main>
  );
}


export default function ResetPasswordPage() {
  return (
    <Suspense
      fallback={
        <main className="universe min-h-screen flex items-center justify-center px-5">
          <p className="text-sm text-white/70">
            Preparing your password reset...
          </p>
        </main>
      }
    >
      <ResetPasswordForm />
    </Suspense>
  );
}