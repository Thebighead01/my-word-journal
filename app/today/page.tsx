"use client";
import Link from "next/link";
import { useLiveQuery } from "dexie-react-hooks";
import { ArrowRight } from "lucide-react";
import { JournalShell, useProfile } from "@/components/journal/journal-shell";
import { useJournal } from "@/components/journal/sync-provider";
import { EntryRow } from "@/components/journal/entry-row";
import { isBlank } from "@/lib/db/entries";
import { ENTRY_TYPES, TYPE_META } from "@/lib/entry-types";
import { useHydrated } from "@/lib/use-hydrated";
import { cn } from "@/lib/utils";

function greeting(tz: string, now: Date) {
  const hour = Number(new Intl.DateTimeFormat("en-GB", { timeZone: tz, hour: "numeric", hour12: false }).format(now));
  if (hour < 5) return "Still up";
  if (hour < 12) return "Good morning";
  if (hour < 17) return "Good afternoon";
  return "Good evening";
}

const QUICK = ["word", "dream", "prayer", "scripture"] as const;

function TodayScreen() {
  const profile = useProfile();
  const { db } = useJournal();
  const now = useHydrated() ? new Date() : null;
  const recent = useLiveQuery(
    () => db.entries.orderBy("entryAt").reverse().filter((e) => !e.deletedAt && !isBlank(e)).limit(4).toArray(),
    [db],
  );
  const total = useLiveQuery(() => db.entries.filter((e) => !e.deletedAt && !isBlank(e)).count(), [db]);

  return (
    <div className="px-5 pb-12 sm:px-8">
      <p className="pt-4 text-caption font-semibold text-ink-3 lg:pt-12">
        {now && new Intl.DateTimeFormat("en-GB", { timeZone: profile.timezone, weekday: "long", day: "numeric", month: "long" }).format(now)}
      </p>
      <h1 className="mt-2 font-serif text-headline font-semibold text-ink sm:text-display">
        {now ? greeting(profile.timezone, now) : "Welcome back"}, {profile.displayName || "friend"}.
      </h1>

      {/* The prompt: one tap to start writing the kind of entry you mean */}
      <section aria-labelledby="prompt" className="book-cloth mt-8 rounded-[var(--radius-spine)_var(--radius-fore)_var(--radius-fore)_var(--radius-spine)] p-6 sm:p-8">
        <h2 id="prompt" className="font-serif text-title font-semibold text-on-cover sm:text-headline">
          What has God said to you today?
        </h2>
        <div className="mt-5 flex flex-wrap gap-2">
          {QUICK.map((t) => {
            const { label, icon: Icon } = TYPE_META[t];
            return (
              <Link
                key={t}
                href={`/entry/?new=${t}`}
                className="inline-flex min-h-11 items-center gap-2 rounded-full bg-on-cover px-4 text-small font-semibold text-cover transition-transform active:scale-[0.97]"
              >
                <Icon className="size-4" aria-hidden />
                {label}
              </Link>
            );
          })}
          <Link
            href="/entry/?new=other"
            className="inline-flex min-h-11 items-center rounded-full border border-on-cover-2/60 px-4 text-small font-semibold text-on-cover"
          >
            Something else
          </Link>
        </div>
        <p className="mt-4 text-caption text-on-cover-2">
          {ENTRY_TYPES.length} kinds of entry: you can change the kind once you start writing.
        </p>
      </section>

      <section aria-labelledby="recent" className="mt-10">
        <div className="flex items-baseline justify-between">
          <h2 id="recent" className="font-serif text-title font-semibold text-ink">
            Recently written
          </h2>
          {!!total && total > 4 && (
            <Link href="/timeline/" className="inline-flex min-h-11 items-center gap-1 text-small font-semibold text-emerald">
              All {total} entries
              <ArrowRight className="size-4" aria-hidden />
            </Link>
          )}
        </div>
        {recent === undefined ? (
          <div className="mt-4 h-24 animate-pulse rounded-[var(--radius-fore)] bg-paper-sunk" aria-busy="true" />
        ) : recent.length === 0 ? (
          <p className={cn("mt-3 max-w-[52ch] text-ui text-ink-2")}>
            Nothing written yet. Whatever you write is saved on this phone straight away, then backed up when
            you&rsquo;re online.
          </p>
        ) : (
          <ul className="mt-3 space-y-1">
            {recent.map((e) => (
              <li key={e.id}>
                <EntryRow entry={e} href={`/entry/?id=${e.id}`} timeZone={profile.timezone} />
              </li>
            ))}
          </ul>
        )}
      </section>

      <section aria-labelledby="memories-title" className="mt-10 border-t border-rule pt-6">
        <h2 id="memories-title" className="text-small font-semibold text-ink">
          Memories
        </h2>
        <p className="mt-1 max-w-[52ch] text-small text-ink-2">
          On the morning an entry turns three months old, it comes back to you here. Then again at six months and a year.
        </p>
      </section>
    </div>
  );
}

export default function TodayPage() {
  return (
    <JournalShell>
      <TodayScreen />
    </JournalShell>
  );
}
