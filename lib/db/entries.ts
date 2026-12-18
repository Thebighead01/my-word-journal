import { journalDb, type LocalEntry } from "./local";
import type { EntryType } from "@/lib/entry-types";

export const BIN_DAYS = 30;

const EMPTY_DOC = { type: "doc", content: [{ type: "paragraph" }] };

export function newEntry(userId: string, type: EntryType = "word", now = new Date()): LocalEntry {
  const iso = now.toISOString();
  return {
    id: crypto.randomUUID(),
    userId,
    type,
    title: "",
    bodyJson: EMPTY_DOC,
    bodyText: "",
    entryAt: iso,
    createdAt: iso,
    updatedAt: iso,
    deletedAt: null,
    version: 0,
    dirty: 1,
  };
}

export function isBlank(e: Pick<LocalEntry, "title" | "bodyText">) {
  return !e.title.trim() && !e.bodyText.trim();
}

export async function saveEntry(entry: LocalEntry) {
  await journalDb(entry.userId).entries.put(entry);
}

export type EntryChanges = Partial<Pick<LocalEntry, "type" | "title" | "bodyJson" | "bodyText" | "entryAt">>;

export async function updateEntry(userId: string, id: string, changes: EntryChanges) {
  const db = journalDb(userId);
  await db.transaction("rw", db.entries, async () => {
    const current = await db.entries.get(id);
    if (!current) return;
    await db.entries.put({ ...current, ...changes, updatedAt: new Date().toISOString(), dirty: 1 });
  });
}

export async function moveToBin(userId: string, id: string) {
  const db = journalDb(userId);
  const now = new Date().toISOString();
  await db.entries.update(id, { deletedAt: now, updatedAt: now, dirty: 1 });
}

export async function restoreFromBin(userId: string, id: string) {
  const db = journalDb(userId);
  await db.entries.update(id, { deletedAt: null, updatedAt: new Date().toISOString(), dirty: 1 });
}

/** Days left before an entry in the bin is deleted for good. */
export function daysLeftInBin(deletedAt: string, now = new Date()) {
  const ms = new Date(deletedAt).getTime() + BIN_DAYS * 86_400_000 - now.getTime();
  return Math.max(0, Math.ceil(ms / 86_400_000));
}

/** Plain text preview for lists: the title, or the first line of the body. */
export function headline(e: Pick<LocalEntry, "title" | "bodyText">) {
  if (e.title.trim()) return e.title.trim();
  const first = e.bodyText.trim().split(/\n+/)[0] ?? "";
  return first.length > 80 ? `${first.slice(0, 77).trimEnd()}…` : first;
}

export function excerpt(e: Pick<LocalEntry, "title" | "bodyText">, max = 160) {
  const text = (e.title.trim() ? e.bodyText : e.bodyText.trim().split(/\n+/).slice(1).join(" ")).replace(/\s+/g, " ").trim();
  return text.length > max ? `${text.slice(0, max - 1).trimEnd()}…` : text;
}

/** Group entries (newest first) into months in the person's time zone. */
export function groupByMonth<T extends { entryAt: string }>(entries: T[], timeZone: string) {
  const fmt = new Intl.DateTimeFormat("en-GB", { timeZone, month: "long", year: "numeric" });
  const keyFmt = new Intl.DateTimeFormat("en-CA", { timeZone, year: "numeric", month: "2-digit" });
  const groups: { key: string; label: string; entries: T[] }[] = [];
  for (const e of [...entries].sort((a, b) => b.entryAt.localeCompare(a.entryAt))) {
    const d = new Date(e.entryAt);
    const key = keyFmt.format(d);
    const last = groups.at(-1);
    if (last?.key === key) last.entries.push(e);
    else groups.push({ key, label: fmt.format(d), entries: [e] });
  }
  return groups;
}
