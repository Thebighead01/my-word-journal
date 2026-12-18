import Dexie, { type EntityTable } from "dexie";
import type { EntryType } from "@/lib/entry-types";

/** An entry as stored on the phone. Field names mirror the Postgres columns. */
export type LocalEntry = {
  id: string;
  userId: string;
  type: EntryType;
  title: string;
  bodyJson: unknown; // Tiptap document
  bodyText: string; // plain text, for search, previews and exports
  entryAt: string; // ISO: when it was received (editable for backfilling)
  createdAt: string;
  updatedAt: string; // last local edit
  deletedAt: string | null; // in the bin since
  version: number; // server version this copy is based on
  /** 1 = has local changes the server hasn't got yet. (Numbers, because IndexedDB can't index booleans.) */
  dirty: 0 | 1;
};

export type SyncMeta = { key: string; value: string };

export class JournalDB extends Dexie {
  entries!: EntityTable<LocalEntry, "id">;
  meta!: EntityTable<SyncMeta, "key">;

  constructor(name: string) {
    super(name);
    this.version(1).stores({
      entries: "id, entryAt, updatedAt, deletedAt, dirty, type",
      meta: "key",
    });
  }
}

// One database per signed-in person, so two accounts on one phone never mix.
const open = new Map<string, JournalDB>();
export function journalDb(userId: string): JournalDB {
  let db = open.get(userId);
  if (!db) {
    db = new JournalDB(`mwj-journal-${userId}`);
    open.set(userId, db);
  }
  return db;
}

/** Ask the browser not to evict our storage under pressure (best effort). */
export async function requestPersistentStorage() {
  try {
    if (navigator.storage?.persisted && !(await navigator.storage.persisted())) {
      await navigator.storage.persist();
    }
  } catch {
    /* not supported */
  }
}
