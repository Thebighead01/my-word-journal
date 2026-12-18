import type { SupabaseClient } from "@supabase/supabase-js";
import type { Remote, RemoteEntry } from "./sync";

const COLUMNS = "id, user_id, type, title, body_json, body_text, entry_at, created_at, updated_at, deleted_at, version";
const PAGE = 500;

export function supabaseRemote(client: SupabaseClient): Remote {
  return {
    async push(rows) {
      const out: RemoteEntry[] = [];
      for (let i = 0; i < rows.length; i += 100) {
        const { data, error } = await client.from("entries").upsert(rows.slice(i, i + 100), { onConflict: "id" }).select(COLUMNS);
        if (error) throw error;
        out.push(...((data ?? []) as RemoteEntry[]));
      }
      return out;
    },
    async pullSince(cursor) {
      const out: RemoteEntry[] = [];
      let from = cursor;
      for (;;) {
        let q = client.from("entries").select(COLUMNS).order("updated_at", { ascending: true }).limit(PAGE);
        if (from) q = q.gt("updated_at", from);
        const { data, error } = await q;
        if (error) throw error;
        const rows = (data ?? []) as RemoteEntry[];
        out.push(...rows);
        if (rows.length < PAGE) return out;
        from = rows.at(-1)!.updated_at;
      }
    },
  };
}
