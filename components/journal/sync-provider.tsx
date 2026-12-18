"use client";
import * as React from "react";
import { useLiveQuery } from "dexie-react-hooks";
import { journalDb, requestPersistentStorage, type JournalDB } from "@/lib/db/local";
import { isBlank } from "@/lib/db/entries";
import { syncOnce } from "@/lib/db/sync";
import { recoverPending } from "@/lib/db/pending";
import { supabaseRemote } from "@/lib/db/supabase-remote";
import { supabase } from "@/lib/supabase/client";

export type SyncState =
  | { kind: "local-only" } // preview mode: no server
  | { kind: "offline"; pending: number }
  | { kind: "syncing"; pending: number }
  | { kind: "pending"; pending: number }
  | { kind: "synced"; at: Date | null }
  | { kind: "error"; pending: number };

type Ctx = { userId: string; db: JournalDB; sync: SyncState; requestSync: () => void };
const SyncContext = React.createContext<Ctx | null>(null);

function useOnline() {
  return React.useSyncExternalStore(
    (cb) => {
      window.addEventListener("online", cb);
      window.addEventListener("offline", cb);
      return () => {
        window.removeEventListener("online", cb);
        window.removeEventListener("offline", cb);
      };
    },
    () => navigator.onLine,
    () => true,
  );
}

export function SyncProvider({ userId, children }: { userId: string; children: React.ReactNode }) {
  // Replay any edit that didn't reach the database before the app last closed.
  const [recovered, setRecovered] = React.useState(false);
  React.useEffect(() => {
    let live = true;
    recoverPending(userId).finally(() => {
      if (live) setRecovered(true);
    });
    return () => {
      live = false;
    };
  }, [userId]);

  const db = journalDb(userId);
  const online = useOnline();
  const [phase, setPhase] = React.useState<"idle" | "syncing" | "error">("idle");
  const [lastSynced, setLastSynced] = React.useState<Date | null>(null);
  const running = React.useRef(false);
  const again = React.useRef(false);
  const timer = React.useRef<ReturnType<typeof setTimeout> | null>(null);

  const pending =
    useLiveQuery(
      () => db.entries.where("dirty").equals(1).filter((e) => !(e.version === 0 && isBlank(e) && !e.deletedAt)).count(),
      [db],
    ) ?? 0;

  const run = React.useCallback(async () => {
    if (!supabase || !navigator.onLine) return;
    if (running.current) {
      again.current = true;
      return;
    }
    running.current = true;
    setPhase("syncing");
    try {
      do {
        again.current = false;
        await syncOnce(db, supabaseRemote(supabase));
      } while (again.current);
      setPhase("idle");
      setLastSynced(new Date());
    } catch {
      setPhase("error");
    } finally {
      running.current = false;
    }
  }, [db]);

  const requestSync = React.useCallback(() => {
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(run, 1500);
  }, [run]);

  React.useEffect(() => {
    requestPersistentStorage();
    const kick = () => void run();
    const onVisible = () => document.visibilityState === "visible" && kick();
    const first = setTimeout(kick, 0);
    window.addEventListener("online", kick);
    document.addEventListener("visibilitychange", onVisible);
    const every = setInterval(kick, 60_000);
    return () => {
      clearTimeout(first);
      window.removeEventListener("online", kick);
      document.removeEventListener("visibilitychange", onVisible);
      clearInterval(every);
    };
  }, [run]);

  let sync: SyncState;
  if (!supabase) sync = { kind: "local-only" };
  else if (!online) sync = { kind: "offline", pending };
  else if (phase === "syncing") sync = { kind: "syncing", pending };
  else if (phase === "error") sync = { kind: "error", pending };
  else if (pending > 0) sync = { kind: "pending", pending };
  else sync = { kind: "synced", at: lastSynced };

  if (!recovered) return null;
  return <SyncContext.Provider value={{ userId, db, sync, requestSync }}>{children}</SyncContext.Provider>;
}

export function useJournal() {
  const ctx = React.useContext(SyncContext);
  if (!ctx) throw new Error("useJournal must be used inside SyncProvider");
  return ctx;
}
