"use client";
import * as React from "react";
import Link from "next/link";
import { useLiveQuery } from "dexie-react-hooks";
import { ChevronLeft, RotateCcw } from "lucide-react";
import { JournalShell, useProfile } from "@/components/journal/journal-shell";
import { useJournal } from "@/components/journal/sync-provider";
import { entryDay } from "@/components/journal/entry-row";
import { Button } from "@/components/ui/button";
import { useToast } from "@/components/ui/toast";
import { daysLeftInBin, headline, restoreFromBin } from "@/lib/db/entries";
import { TYPE_META } from "@/lib/entry-types";
import { cn } from "@/lib/utils";

function BinScreen() {
  const { db, userId, requestSync } = useJournal();
  const profile = useProfile();
  const toast = useToast();
  const items = useLiveQuery(
    () => db.entries.filter((e) => !!e.deletedAt).toArray().then((l) => l.sort((a, b) => b.deletedAt!.localeCompare(a.deletedAt!))),
    [db],
  );

  return (
    <section className="px-5 pb-12 sm:px-8">
      <Link href="/timeline/" className="-ml-2 mt-2 inline-flex min-h-11 items-center gap-1 rounded-md px-2 font-semibold text-ink-2 hover:text-ink">
        <ChevronLeft className="size-5" aria-hidden />
        Timeline
      </Link>
      <h1 className="mt-2 font-serif text-headline font-semibold text-ink">Recently deleted</h1>
      <p className="mt-2 max-w-[52ch] text-ui text-ink-2">
        Entries stay here for 30 days, then they&rsquo;re deleted for good from this phone and from the backup.
      </p>

      {items === undefined ? (
        <div className="mt-8 h-24 animate-pulse rounded-[var(--radius-fore)] bg-paper-sunk" aria-busy="true" />
      ) : items.length === 0 ? (
        <p className="mt-10 text-ui text-ink-3">The bin is empty.</p>
      ) : (
        <ul className="mt-8 divide-y divide-rule border-y border-rule">
          {items.map((e) => {
            const meta = TYPE_META[e.type];
            const left = daysLeftInBin(e.deletedAt!);
            return (
              <li key={e.id} className="flex items-center gap-4 py-4">
                <div className="min-w-0 flex-1">
                  <p className="text-caption">
                    <span className={cn("font-semibold", meta.text)}>{meta.label}</span>
                    <span className="text-ink-3"> · {entryDay(e.entryAt, profile.timezone)}</span>
                  </p>
                  <p className="mt-1 truncate font-serif text-title text-ink">{headline(e) || "Untitled"}</p>
                  <p className={cn("mt-1 text-caption", left <= 3 ? "font-semibold text-danger" : "text-ink-3")}>
                    {left === 0 ? "Deleted for good today" : left === 1 ? "1 day left" : `${left} days left`}
                  </p>
                </div>
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={async () => {
                    await restoreFromBin(userId, e.id);
                    requestSync();
                    toast({ message: "Restored to your timeline." });
                  }}
                >
                  <RotateCcw />
                  Restore
                </Button>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}

export default function BinPage() {
  return (
    <JournalShell>
      <BinScreen />
    </JournalShell>
  );
}
