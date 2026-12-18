"use client";
import * as React from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { ChevronLeft } from "lucide-react";
import { JournalShell } from "@/components/journal/journal-shell";
import { useJournal } from "@/components/journal/sync-provider";
import { SyncStatus } from "@/components/journal/sync-status";
import { EditorSkeleton, EntryEditor } from "@/components/editor/entry-editor";
import { newEntry, saveEntry } from "@/lib/db/entries";
import { ENTRY_TYPES, type EntryType } from "@/lib/entry-types";

function EntryScreen() {
  const params = useSearchParams();
  const router = useRouter();
  const { userId } = useJournal();
  const id = params.get("id");
  const isNew = params.get("new");
  const creating = React.useRef(false);

  // "Write" creates the entry on the phone first, then opens it, so nothing typed can be lost.
  React.useEffect(() => {
    if (id || !isNew || creating.current) return;
    creating.current = true;
    const type = (ENTRY_TYPES as readonly string[]).includes(isNew) ? (isNew as EntryType) : "word";
    const e = newEntry(userId, type);
    saveEntry(e).then(() => router.replace(`/entry/?id=${e.id}&fresh=1`));
  }, [id, isNew, userId, router]);

  return (
    <>
      <header className="sticky top-0 z-20 flex h-16 items-center justify-between border-b border-rule bg-paper/95 px-3 backdrop-blur-md sm:px-6 lg:hidden">
        <Link href="/timeline/" className="inline-flex min-h-11 items-center gap-1 rounded-md px-2 font-semibold text-ink-2 hover:text-ink">
          <ChevronLeft className="size-5" aria-hidden />
          Timeline
        </Link>
        <SyncStatus />
      </header>
      {id ? <EntryEditor id={id} autoFocus={params.get("fresh") === "1"} onLeave={() => router.push("/timeline/")} /> : <EditorSkeleton />}
    </>
  );
}

export default function EntryPage() {
  return (
    <JournalShell hideNavOnMobile>
      <React.Suspense fallback={<EditorSkeleton />}>
        <EntryScreen />
      </React.Suspense>
    </JournalShell>
  );
}
