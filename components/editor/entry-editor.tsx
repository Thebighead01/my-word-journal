"use client";
import * as React from "react";
import { useLiveQuery } from "dexie-react-hooks";
import { CalendarDays, Trash2 } from "lucide-react";
import { useJournal } from "@/components/journal/sync-provider";
import { useProfile } from "@/components/journal/journal-shell";
import { useToast } from "@/components/ui/toast";
import { Button } from "@/components/ui/button";
import { inputClass } from "@/components/ui/field";
import { TypePicker } from "./type-picker";
import { BodyEditor } from "./body-editor";
import { isBlank, moveToBin, restoreFromBin, updateEntry, type EntryChanges } from "@/lib/db/entries";
import type { LocalEntry } from "@/lib/db/local";
import { clearPending, rememberPending } from "@/lib/db/pending";
import { TYPE_META } from "@/lib/entry-types";
import { cn } from "@/lib/utils";

const SAVE_DELAY = 350;

function toLocalInput(iso: string) {
  const d = new Date(iso);
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

export function formatEntryDate(iso: string, timeZone: string) {
  return new Intl.DateTimeFormat("en-GB", {
    timeZone, weekday: "long", day: "numeric", month: "long", year: "numeric", hour: "numeric", minute: "2-digit", hour12: true,
  }).format(new Date(iso));
}

/** Loads one entry from the phone and hands it to the form once. */
export function EntryEditor({ id, autoFocus, onLeave }: { id: string; autoFocus?: boolean; onLeave?: () => void }) {
  const { db } = useJournal();
  const entry = useLiveQuery(() => db.entries.get(id), [db, id], null);
  const [first, setFirst] = React.useState<LocalEntry | null>(null);
  if (entry && (!first || first.id !== entry.id)) setFirst(entry);

  if (entry === null && !first) return <EditorSkeleton />;
  if (!first) {
    return (
      <div className="px-5 py-16 sm:px-8">
        <h1 className="font-serif text-title font-semibold text-ink">This entry isn&rsquo;t on this phone</h1>
        <p className="mt-2 max-w-[52ch] text-ui text-ink-2">
          It may have been deleted, or it hasn&rsquo;t synced here yet. Check the bin, or wait until you&rsquo;re online.
        </p>
      </div>
    );
  }
  return <EntryForm key={first.id} entry={first} autoFocus={autoFocus} onLeave={onLeave} live={entry ?? undefined} />;
}

function EntryForm({ entry, autoFocus, onLeave, live }: { entry: LocalEntry; autoFocus?: boolean; onLeave?: () => void; live?: LocalEntry }) {
  const { db, userId, requestSync } = useJournal();
  const profile = useProfile();
  const toast = useToast();
  const [type, setType] = React.useState(entry.type);
  const [title, setTitle] = React.useState(entry.title);
  const [entryAt, setEntryAt] = React.useState(entry.entryAt);
  const [editingDate, setEditingDate] = React.useState(false);
  const [saveState, setSaveState] = React.useState<"saved" | "saving">("saved");

  const pending = React.useRef<EntryChanges>({});
  const timer = React.useRef<ReturnType<typeof setTimeout> | null>(null);

  const flush = React.useCallback(async () => {
    if (timer.current) clearTimeout(timer.current);
    timer.current = null;
    const changes = pending.current;
    pending.current = {};
    if (Object.keys(changes).length === 0) return;
    await updateEntry(userId, entry.id, changes);
    if (!timer.current) clearPending(userId, entry.id);
    setSaveState("saved");
    requestSync();
  }, [userId, entry.id, requestSync]);

  const queue = React.useCallback(
    (changes: EntryChanges) => {
      pending.current = { ...pending.current, ...changes };
      rememberPending(userId, entry.id, changes);
      setSaveState("saving");
      if (timer.current) clearTimeout(timer.current);
      timer.current = setTimeout(flush, SAVE_DELAY);
    },
    [flush, userId, entry.id],
  );

  // Never lose a keystroke: write immediately when the page is hidden or left.
  React.useEffect(() => {
    const now = () => void flush();
    const onHide = () => document.visibilityState === "hidden" && now();
    window.addEventListener("pagehide", now);
    document.addEventListener("visibilitychange", onHide);
    return () => {
      window.removeEventListener("pagehide", now);
      document.removeEventListener("visibilitychange", onHide);
      void flush().then(async () => {
        // An entry that was opened and left empty is not kept.
        const e = await db.entries.get(entry.id);
        if (e && e.version === 0 && isBlank(e) && !e.deletedAt) await db.entries.delete(e.id);
      });
    };
  }, [flush, db, entry.id]);

  async function onDelete() {
    await flush();
    await moveToBin(userId, entry.id);
    requestSync();
    toast({
      message: "Moved to the bin. It stays there for 30 days.",
      action: { label: "Undo", run: () => restoreFromBin(userId, entry.id).then(requestSync) },
    });
    onLeave?.();
  }

  const meta = TYPE_META[type];
  const synced = live && !live.dirty && live.version > 0;

  return (
    <article className="px-5 pb-40 pt-4 sm:px-8 lg:pb-16">
      <div className="flex min-h-11 items-center justify-between gap-3">
        <p className="text-caption text-ink-3" role="status" aria-live="polite">
          {saveState === "saving" ? "Saving…" : synced ? "Saved and backed up" : "Saved on this phone"}
        </p>
        <Button variant="quiet" size="sm" onClick={onDelete} className="-mr-3">
          <Trash2 />
          Move to bin
        </Button>
      </div>

      <div className="mt-4">
        <TypePicker
          value={type}
          onChange={(t) => {
            setType(t);
            queue({ type: t });
          }}
        />
      </div>

      <div className="mt-6">
        {editingDate ? (
          <div className="flex flex-wrap items-center gap-3">
            <label htmlFor="entry-date" className="sr-only">
              When you received this
            </label>
            <input
              id="entry-date"
              type="datetime-local"
              autoFocus
              className={cn(inputClass, "w-auto")}
              value={toLocalInput(entryAt)}
              max={toLocalInput(new Date().toISOString())}
              onChange={(e) => {
                if (!e.target.value) return;
                const iso = new Date(e.target.value).toISOString();
                setEntryAt(iso);
                queue({ entryAt: iso });
              }}
            />
            <Button variant="quiet" size="sm" onClick={() => setEditingDate(false)}>
              Done
            </Button>
          </div>
        ) : (
          <button
            type="button"
            onClick={() => setEditingDate(true)}
            className="-ml-2 inline-flex min-h-11 items-center gap-2 rounded-md px-2 text-small text-ink-2 hover:bg-paper-sunk hover:text-ink"
            aria-label={`Received ${formatEntryDate(entryAt, profile.timezone)}. Change date`}
          >
            <CalendarDays className={cn("size-4", meta.text)} aria-hidden />
            {formatEntryDate(entryAt, profile.timezone)}
          </button>
        )}
      </div>

      <label htmlFor="entry-title" className="sr-only">
        Title
      </label>
      <input
        id="entry-title"
        value={title}
        maxLength={200}
        placeholder="Title (optional)"
        onChange={(e) => {
          setTitle(e.target.value);
          queue({ title: e.target.value });
        }}
        className="mt-2 min-h-11 w-full border-b border-transparent bg-transparent font-serif text-headline font-semibold text-ink placeholder:font-normal placeholder:text-ink-3 focus:border-rule-strong focus:outline-none"
      />

      <div className="mt-4">
        <BodyEditor
          initial={entry.bodyJson}
          placeholder={meta.prompt}
          autoFocus={autoFocus}
          onChange={(bodyJson, bodyText) => queue({ bodyJson, bodyText })}
        />
      </div>
    </article>
  );
}

export function EditorSkeleton() {
  return (
    <div className="px-5 pt-8 sm:px-8" aria-busy="true" aria-label="Loading entry">
      <div className="flex gap-2">
        {[0, 1, 2, 3].map((i) => (
          <div key={i} className="h-11 w-24 animate-pulse rounded-full bg-paper-sunk" />
        ))}
      </div>
      <div className="mt-8 h-4 w-56 animate-pulse rounded bg-paper-sunk" />
      <div className="mt-4 h-9 w-2/3 animate-pulse rounded bg-paper-sunk" />
      <div className="mt-6 space-y-3">
        <div className="h-4 w-full animate-pulse rounded bg-paper-sunk" />
        <div className="h-4 w-11/12 animate-pulse rounded bg-paper-sunk" />
        <div className="h-4 w-3/4 animate-pulse rounded bg-paper-sunk" />
      </div>
    </div>
  );
}
