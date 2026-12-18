import { updateEntry, type EntryChanges } from "./entries";

/**
 * A synchronous safety net for autosave. IndexedDB writes are asynchronous, so
 * a tab closed mid-save could lose the last few words. Every change is also
 * written to localStorage at once, cleared after the database write lands, and
 * replayed into the database on the next start if it never did.
 */
const PREFIX = "mwj-pending:";

export function rememberPending(userId: string, entryId: string, changes: EntryChanges) {
  try {
    const key = `${PREFIX}${userId}:${entryId}`;
    const prev = JSON.parse(localStorage.getItem(key) ?? "{}") as EntryChanges;
    localStorage.setItem(key, JSON.stringify({ ...prev, ...changes }));
  } catch {
    /* storage full or blocked: the normal save still runs */
  }
}

export function clearPending(userId: string, entryId: string) {
  try {
    localStorage.removeItem(`${PREFIX}${userId}:${entryId}`);
  } catch {
    /* ignore */
  }
}

export async function recoverPending(userId: string) {
  let keys: string[] = [];
  try {
    keys = Object.keys(localStorage).filter((k) => k.startsWith(`${PREFIX}${userId}:`));
  } catch {
    return 0;
  }
  for (const key of keys) {
    const entryId = key.slice(`${PREFIX}${userId}:`.length);
    try {
      const changes = JSON.parse(localStorage.getItem(key) ?? "{}") as EntryChanges;
      await updateEntry(userId, entryId, changes);
      localStorage.removeItem(key);
    } catch {
      /* leave it for next time */
    }
  }
  return keys.length;
}
