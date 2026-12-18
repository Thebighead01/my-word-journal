import "fake-indexeddb/auto";
import { beforeEach, describe, expect, it } from "vitest";
import { JournalDB } from "@/lib/db/local";
import { newEntry } from "@/lib/db/entries";
import { syncOnce, type Remote, type RemoteEntry } from "@/lib/db/sync";

/** An in-memory server that behaves like the Postgres trigger: bumps version, keeps history. */
function fakeServer() {
  const rows = new Map<string, RemoteEntry>();
  const history: RemoteEntry[] = [];
  let clock = Date.parse("2026-12-18T10:00:00Z");
  const tick = () => new Date((clock += 1000)).toISOString();
  const remote: Remote & { rows: typeof rows; history: typeof history; online: boolean } = {
    rows,
    history,
    online: true,
    async push(input) {
      if (!this.online) throw new Error("offline");
      return input.map((r) => {
        const old = rows.get(r.id);
        if (old) history.push(old);
        const saved: RemoteEntry = { ...r, updated_at: tick(), version: old ? old.version + 1 : 1 };
        rows.set(r.id, saved);
        return saved;
      });
    },
    async pullSince(cursor) {
      if (!this.online) throw new Error("offline");
      return [...rows.values()].filter((r) => !cursor || r.updated_at > cursor).sort((a, b) => a.updated_at.localeCompare(b.updated_at));
    },
  };
  return remote;
}

let n = 0;
const freshDb = () => new JournalDB(`test-${n++}`);
const USER = "11111111-1111-1111-1111-111111111111";

describe("sync", () => {
  let server: ReturnType<typeof fakeServer>;
  beforeEach(() => {
    server = fakeServer();
  });

  it("uploads a new entry and marks it clean", async () => {
    const db = freshDb();
    const e = { ...newEntry(USER), bodyText: "Wait on me." };
    await db.entries.put(e);
    const res = await syncOnce(db, server);
    expect(res.pushed).toBe(1);
    expect(server.rows.get(e.id)?.body_text).toBe("Wait on me.");
    expect((await db.entries.get(e.id))?.dirty).toBe(0);
    expect(res.pending).toBe(0);
  });

  it("keeps entries written offline and sends them when back online", async () => {
    const db = freshDb();
    const e = { ...newEntry(USER), bodyText: "Written on the bus" };
    await db.entries.put(e);
    server.online = false;
    await expect(syncOnce(db, server)).rejects.toThrow();
    expect((await db.entries.get(e.id))?.dirty).toBe(1);
    server.online = true;
    await syncOnce(db, server);
    expect(server.rows.get(e.id)?.body_text).toBe("Written on the bus");
  });

  it("does not upload a blank draft", async () => {
    const db = freshDb();
    await db.entries.put(newEntry(USER));
    const res = await syncOnce(db, server);
    expect(res.pushed).toBe(0);
    expect(server.rows.size).toBe(0);
  });

  it("brings entries from another phone", async () => {
    const phoneA = freshDb();
    const phoneB = freshDb();
    const e = { ...newEntry(USER), bodyText: "From phone A" };
    await phoneA.entries.put(e);
    await syncOnce(phoneA, server);
    const res = await syncOnce(phoneB, server);
    expect(res.pulled).toBe(1);
    expect((await phoneB.entries.get(e.id))?.bodyText).toBe("From phone A");
  });

  it("on a conflict, the last edit wins and the other is kept in history", async () => {
    const phoneA = freshDb();
    const phoneB = freshDb();
    const e = { ...newEntry(USER), bodyText: "Original" };
    await phoneA.entries.put(e);
    await syncOnce(phoneA, server);
    await syncOnce(phoneB, server);

    // Both phones edit offline; A syncs first, then B.
    await phoneA.entries.update(e.id, { bodyText: "Edit from A", dirty: 1 });
    await phoneB.entries.update(e.id, { bodyText: "Edit from B", dirty: 1 });
    await syncOnce(phoneA, server);
    await syncOnce(phoneB, server);

    expect(server.rows.get(e.id)?.body_text).toBe("Edit from B");
    expect(server.history.map((h) => h.body_text)).toContain("Edit from A");
    await syncOnce(phoneA, server);
    expect((await phoneA.entries.get(e.id))?.bodyText).toBe("Edit from B");
  });

  it("keeps typing that happened while a sync was in flight", async () => {
    const db = freshDb();
    const e = { ...newEntry(USER), bodyText: "First" };
    await db.entries.put(e);
    const slowPush = server.push.bind(server);
    server.push = async (rows) => {
      await db.entries.update(e.id, { bodyText: "First and more", updatedAt: new Date().toISOString() + "x" });
      return slowPush(rows);
    };
    await syncOnce(db, server);
    const local = await db.entries.get(e.id);
    expect(local?.bodyText).toBe("First and more");
    expect(local?.dirty).toBe(1);
  });

  it("forgets bin entries after 30 days", async () => {
    const db = freshDb();
    const e = { ...newEntry(USER), bodyText: "Old", deletedAt: "2026-10-01T00:00:00Z" };
    await db.entries.put(e);
    await syncOnce(db, server, new Date("2026-12-18T00:00:00Z"));
    expect(await db.entries.get(e.id)).toBeUndefined();
  });
});
