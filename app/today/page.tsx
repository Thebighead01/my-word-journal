"use client";
import Link from "next/link";
import { PenLine } from "lucide-react";
import { useGuard } from "@/components/account-provider";
import { AppHeader } from "@/components/journal/app-header";
import { buttonVariants } from "@/components/ui/button";
import { useHydrated } from "@/lib/use-hydrated";

function greeting(tz: string, now: Date) {
  const hour = Number(new Intl.DateTimeFormat("en-GB", { timeZone: tz, hour: "numeric", hour12: false }).format(now));
  if (hour < 5) return "Still up";
  if (hour < 12) return "Good morning";
  if (hour < 17) return "Good afternoon";
  return "Good evening";
}

export default function Today() {
  const { state, allowed } = useGuard("journal");
  const now = useHydrated() ? new Date() : null;

  if (!allowed || state.status !== "ready" || !now) {
    return (
      <main className="mx-auto max-w-3xl px-5 pt-24 sm:px-8" aria-busy="true" aria-label="Loading today">
        <div className="h-9 w-64 animate-pulse rounded-md bg-paper-sunk" />
        <div className="mt-3 h-4 w-40 animate-pulse rounded bg-paper-sunk" />
        <div className="mt-10 h-48 animate-pulse rounded-[var(--radius-fore)] bg-paper-sunk" />
      </main>
    );
  }

  const { profile } = state;
  const date = new Intl.DateTimeFormat("en-GB", { timeZone: profile.timezone, weekday: "long", day: "numeric", month: "long" }).format(now);

  return (
    <>
      <AppHeader />
      <main className="mx-auto w-full max-w-3xl px-5 pb-16 sm:px-8">
        <p className="pt-6 text-caption font-semibold uppercase tracking-[0.08em] text-ink-3">{date}</p>
        <h1 className="mt-2 font-serif text-headline font-semibold text-ink sm:text-display">
          {greeting(profile.timezone, now)}, {profile.displayName || "friend"}.
        </h1>

        <section aria-labelledby="empty-title" className="page-card mt-10 p-6 sm:p-8">
          <h2 id="empty-title" className="font-serif text-title font-semibold text-ink">
            Nothing written yet
          </h2>
          <p className="mt-2 max-w-[52ch] text-ui text-ink-2">
            When God speaks, write it down here. It&rsquo;s saved on this phone straight away and backed up when
            you&rsquo;re online.
          </p>
          <Link href="/write/" className={buttonVariants({ className: "mt-6" })}>
            <PenLine />
            Write your first entry
          </Link>
        </section>

        <section aria-labelledby="memories-title" className="mt-10 border-t border-rule pt-6">
          <h2 id="memories-title" className="text-small font-semibold text-ink">
            Memories
          </h2>
          <p className="mt-1 max-w-[52ch] text-small text-ink-2">
            Three months after your first entry, it comes back to you here on the morning it turns three months old.
            Then again at six months and a year.
          </p>
        </section>
      </main>
    </>
  );
}
