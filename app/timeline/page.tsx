"use client";
import * as React from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useLiveQuery } from "dexie-react-hooks";
import { PenLine, Trash2 } from "lucide-react";
import { JournalShell, useProfile } from "@/components/journal/journal-shell";
import { useJournal } from "@/components/journal/sync-provider";
import { EntryRow } from "@/components/journal/entry-row";
import { EntryEditor } from "@/components/editor/entry-editor";
import { buttonVariants } from "@/components/ui/button";
import { groupByMonth, isBlank } from "@/lib/db/entries";
import { useMedia } from "@/lib/use-media";
import { cn } from "@/lib/utils";

function TimelineScreen() {
  const { db } = useJournal();
  const profile = useProfile();
  const params = useSearchParams();
  const router = useRouter();
  const wide = useMedia("(min-width: 1024px)");
  const selected = params.get("id");

  const entries = useLiveQuery(
    () => db.entries.orderBy("entryAt").reverse().filter((e) => !e.deletedAt && !isBlank(e)).toArray(),
    [db],
  );
  const binCount = useLiveQuery(() => db.entries.filter((e) => !!e.deletedAt).count(), [db]) ?? 0;
  const groups = React.useMemo(() => (entries ? groupByMonth(entries, profile.timezone) : []), [entries, profile.timezone]);

  // On desktop, open the newest entry when none is chosen.
  const openId = wide ? (selected ?? entries?.[0]?.id ?? null) : null;
  const hrefFor = (id: string) => (wide ? `/timeline/?id=${id}` : `/entry/?id=${id}`);

  const list = (
    <section aria-labelledby="timeline-title" className="px-5 pb-10 sm:px-8 lg:px-6">
      <div className="flex items-end justify-between gap-4 pt-4 lg:pt-10">
        <div>
          <h1 id="timeline-title" className="font-serif text-headline font-semibold text-ink">
            Timeline
          </h1>
          {entries && entries.length > 0 && (
            <p className="mt-1 text-small text-ink-2">
              {entries.length === 1 ? "1 entry" : `${entries.length} entries`}
            </p>
          )}
        </div>
        <Link href="/bin/" className={buttonVariants({ variant: "quiet", size: "sm", className: "-mr-3" })}>
          <Trash2 />
          Bin{binCount ? ` (${binCount})` : ""}
        </Link>
      </div>

      {entries === undefined ? (
        <div className="mt-8 space-y-4" aria-busy="true" aria-label="Loading entries">
          {[0, 1, 2].map((i) => (
            <div key={i} className="h-24 animate-pulse rounded-[var(--radius-fore)] bg-paper-sunk" />
          ))}
        </div>
      ) : entries.length === 0 ? (
        <div className="page-card mt-8 p-6">
          <h2 className="font-serif text-title font-semibold text-ink">Your timeline is empty</h2>
          <p className="mt-2 max-w-[48ch] text-ui text-ink-2">
            Every word, dream and prayer you write appears here, newest first, grouped by month.
          </p>
          <Link href="/entry/?new=1" className={buttonVariants({ className: "mt-5" })}>
            <PenLine />
            Write your first entry
          </Link>
        </div>
      ) : (
        <div className="mt-4">
          {groups.map((g) => (
            <section key={g.key} aria-labelledby={`m-${g.key}`}>
              <h2
                id={`m-${g.key}`}
                className="sticky top-0 z-10 -mx-5 flex items-baseline justify-between bg-paper/95 px-5 pb-2 pt-6 backdrop-blur-md sm:-mx-8 sm:px-8 lg:-mx-6 lg:px-6"
              >
                <span className="font-serif text-title font-semibold text-ink">{g.label}</span>
                <span className="text-caption text-ink-3">{g.entries.length}</span>
              </h2>
              <ul className="space-y-1">
                {g.entries.map((e) => (
                  <li key={e.id}>
                    <EntryRow entry={e} href={hrefFor(e.id)} timeZone={profile.timezone} selected={openId === e.id} />
                  </li>
                ))}
              </ul>
            </section>
          ))}
        </div>
      )}
    </section>
  );

  if (!wide) return list;

  return (
    <div className="grid min-h-dvh grid-cols-[minmax(20rem,26rem)_1fr]">
      <div className="h-dvh overflow-y-auto border-r border-rule">{list}</div>
      <div className="h-dvh overflow-y-auto">
        {openId ? (
          <div className="mx-auto max-w-3xl pt-6">
            <EntryEditor key={openId} id={openId} onLeave={() => router.replace("/timeline/")} />
          </div>
        ) : (
          <div className={cn("grid h-full place-items-center p-10 text-center")}>
            <p className="max-w-[36ch] text-ui text-ink-2">Choose an entry to read it here, or write a new one.</p>
          </div>
        )}
      </div>
    </div>
  );
}

export default function TimelinePage() {
  return (
    <JournalShell wide>
      <React.Suspense>
        <TimelineScreen />
      </React.Suspense>
    </JournalShell>
  );
}
