"use client";
import * as React from "react";
import { useGuard } from "@/components/account-provider";
import { Wordmark } from "@/components/brand/wordmark";
import { MemoryCard } from "@/components/memory/memory-card";
import { Button } from "@/components/ui/button";
import { Field, Input } from "@/components/ui/field";
import { sendMagicLink, signInWithGoogle } from "@/lib/account";

function GoogleG() {
  return (
    <svg viewBox="0 0 18 18" aria-hidden>
      <path fill="#4285F4" d="M17.64 9.2c0-.64-.06-1.25-.16-1.84H9v3.48h4.84a4.14 4.14 0 0 1-1.8 2.72v2.26h2.92c1.7-1.57 2.68-3.88 2.68-6.62z" />
      <path fill="#34A853" d="M9 18c2.43 0 4.47-.8 5.96-2.18l-2.92-2.26c-.8.54-1.84.86-3.04.86-2.34 0-4.32-1.58-5.03-3.7H.96v2.33A9 9 0 0 0 9 18z" />
      <path fill="#FBBC05" d="M3.97 10.72A5.41 5.41 0 0 1 3.68 9c0-.6.1-1.18.29-1.72V4.95H.96A9 9 0 0 0 0 9c0 1.45.35 2.83.96 4.05l3.01-2.33z" />
      <path fill="#EA4335" d="M9 3.58c1.32 0 2.5.45 3.44 1.35l2.58-2.58A9 9 0 0 0 .96 4.95l3.01 2.33C4.68 5.16 6.66 3.58 9 3.58z" />
    </svg>
  );
}

export default function Welcome() {
  const { allowed } = useGuard("signed-out");
  const [email, setEmail] = React.useState("");
  const [sentTo, setSentTo] = React.useState<string | null>(null);
  const [error, setError] = React.useState<string | null>(null);
  const [busy, setBusy] = React.useState<"email" | "google" | null>(null);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setBusy("email");
    const res = await sendMagicLink(email);
    setBusy(null);
    if (res.ok) setSentTo(email.trim());
    else setError(res.message);
  }

  async function onGoogle() {
    setError(null);
    setBusy("google");
    const res = await signInWithGoogle();
    if (!res.ok) {
      setBusy(null);
      setError(res.message);
    }
  }

  if (!allowed) return <main className="min-h-dvh" aria-busy="true" />;

  return (
    <main className="grid min-h-dvh w-full grid-cols-1 lg:grid-cols-[1.1fr_1fr]">
      {/* The thesis: what this journal is for, shown as the thing itself */}
      <section className="book-cloth flex flex-col px-5 pb-0 pt-6 sm:px-10 lg:justify-center lg:px-16 lg:py-16 xl:pl-[max(4rem,calc((100vw-72rem)/2))]">
        <Wordmark onCover />
        <h1 className="mt-10 max-w-[18ch] font-serif text-headline font-semibold text-on-cover sm:text-display lg:mt-14">
          Write down what God says. Read it again when it comes to pass.
        </h1>
        <p className="mt-4 max-w-[46ch] text-ui text-on-cover-2">
          A private journal for words, prophecies, dreams and prayers. Every entry is backed up as you type, and
          brought back to you 3 months, 6 months and a year later.
        </p>
        <MemoryCard
          className="relative -mb-10 mt-8 max-w-md shadow-[var(--shadow-2)] lg:mb-0 lg:mt-12"
          ago="1 year ago today"
          type="Word"
          body="Wait on me. The door you keep knocking on will open in its season."
          received="Received 18 December 2025, 6:12 am"
        />
      </section>

      <section className="flex flex-col px-5 pb-10 pt-20 sm:px-10 lg:justify-center lg:px-16 lg:py-16">
        <div className="w-full max-w-md">
          {sentTo ? (
            <div role="status" className="page-card p-6">
              <h2 className="font-serif text-title font-semibold text-ink">Check your email</h2>
              <p className="mt-2 text-ui text-ink-2">
                We sent a sign-in link to <span className="font-semibold text-ink">{sentTo}</span>. Open it on this
                device to continue. It can take a minute to arrive; check spam if you don&rsquo;t see it.
              </p>
              <Button variant="quiet" size="sm" className="mt-4 -ml-4" onClick={() => setSentTo(null)}>
                Use a different email
              </Button>
            </div>
          ) : (
            <>
              <h2 className="font-serif text-title font-semibold text-ink">Start your journal</h2>
              <p className="mt-1 text-small text-ink-2">No password. We&rsquo;ll email you a link to sign in.</p>
              <form onSubmit={onSubmit} noValidate className="mt-6 flex flex-col gap-4">
                <Field id="email" label="Email" error={error}>
                  {(aria) => (
                    <Input
                      {...aria}
                      type="email"
                      inputMode="email"
                      autoComplete="email"
                      placeholder="you@example.com"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      required
                    />
                  )}
                </Field>
                <Button type="submit" block disabled={busy !== null}>
                  {busy === "email" ? "Sending link…" : "Email me a sign-in link"}
                </Button>
              </form>
              <div className="my-6 flex items-center gap-4 text-caption text-ink-3" aria-hidden>
                <span className="h-px flex-1 bg-rule" />
                or
                <span className="h-px flex-1 bg-rule" />
              </div>
              <Button variant="secondary" block onClick={onGoogle} disabled={busy !== null}>
                <GoogleG />
                {busy === "google" ? "Opening Google…" : "Continue with Google"}
              </Button>
            </>
          )}
          <p className="mt-8 border-t border-rule pt-6 text-small text-ink-2">
            Free for everyone, with no ads and no premium plan. Your entries are private to you and are never sold.
          </p>
        </div>
      </section>
    </main>
  );
}
