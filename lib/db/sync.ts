import { BIN_DAYS, isBlank } from "./entries";
import type { JournalDB, LocalEntry } from "./local";
import type { EntryType } from "@/lib/entry-types";

/** An entry row as Postgres stores it. */
export type RemoteEntry = {
  id: string;
  user_id: string;
  type: EntryType;
  title: string | null;
  body_json: unknown;
  body_text: string;
  entry_at: string;
  created_at: string;
  updated_at: string;
  deleted_at: string | null;
  version: number;
};

export interface Remote {
  /** Insert or update rows; returns them as the server stored them. */
  push(rows: Omit<RemoteEntry, "updated_at" | "version">[]): Promise<RemoteEntry[]>;
  /** Rows changed on the server after `cursor` (server time), oldest first. */
  pullSince(cursor: string | null): Promise<RemoteEntry[]>;
}

export function toRemote(e: LocalEntry): Omit<RemoteEntry, "updated_at" | "version"> {
  return {
    id: e.id,
    user_id: e.userId,
    type: e.type,
    title: e.title || null,
    body_json: e.bodyJson,
    body_text: e.bodyText,
    entry_at: e.entryAt,
    created_at: e.createdAt,
    deleted_at: e.deletedAt,
  };
}

export function fromRemote(r: RemoteEntry): LocalEntry {
  return {
    id: r.id,
    userId: r.user_id,
    type: r.type,
    title: r.title ?? "",
    bodyJson: r.body_json,
    bodyText: r.body_text,
    entryAt: r.entry_at,
    createdAt: r.created_at,
    updatedAt: r.updated_at,
    deletedAt: r.deleted_at,
    version: r.version,
    dirty: 0,
  };
}

const CURSOR = "pull-cursor";

export type SyncResult = { pushed: number; pulled: number; pending: number };

/**
 * One round of sync.
 * Conflicts: last write wins. A phone with unsent changes keeps them and sends
 * them next; the server copies the version it replaces into entry_versions,
 * so no text is ever lost either way.
 */
export async function syncOnce(db: JournalDB, remote: Remote, now = new Date()): Promise<SyncResult> {
  // 1. Push local changes. Empty drafts that never reached the server stay local.
  const dirty = (await db.entries.where("dirty").equals(1).toArray()).filter(
    (e) => !(e.version === 0 && isBlank(e) && !e.deletedAt),
  );
  let cursor = (await db.meta.get(CURSOR))?.value ?? null;
  const bump = (t: string) => {
    if (!cursor || t > cursor) cursor = t;
  };

  if (dirty.length) {
    const saved = await remote.push(dirty.map(toRemote));
    await db.transaction("rw", db.entries, async () => {
      for (const row of saved) {
        const sent = dirty.find((d) => d.id === row.id);
        const current = await db.entries.get(row.id);
        if (!current || !sent) continue;
        // If the person kept typing while we were sending, keep it dirty.
        const changedSince = current.updatedAt !== sent.updatedAt;
        await db.entries.put({ ...current, version: row.version, dirty: changedSince ? 1 : 0 });
      }
    });
  }

  // 2. Pull changes made on other devices.
  const rows = await remote.pullSince(cursor);
  let pulled = 0;
  await db.transaction("rw", db.entries, async () => {
    for (const row of rows) {
      bump(row.updated_at);
      const local = await db.entries.get(row.id);
      if (local?.dirty) continue; // local edit is newer; it goes up next round
      if (local && local.version >= row.version && local.updatedAt === row.updated_at) continue;
      await db.entries.put(fromRemote(row));
      pulled++;
    }
  });
  if (cursor) await db.meta.put({ key: CURSOR, value: cursor });

  // 3. Forget bin entries older than 30 days (the server deletes its copy too).
  const cutoff = new Date(now.getTime() - BIN_DAYS * 86_400_000).toISOString();
  const expired = await db.entries.where("deletedAt").below(cutoff).filter((e) => !!e.deletedAt && !e.dirty).primaryKeys();
  if (expired.length) await db.entries.bulkDelete(expired);

  const pending = await db.entries.where("dirty").equals(1).count();
  return { pushed: dirty.length, pulled, pending };
}
