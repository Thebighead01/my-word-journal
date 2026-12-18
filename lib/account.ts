import { supabase } from "@/lib/supabase/client";

export type Translation = "KJV" | "NIV";

export type Profile = {
  id: string;
  email: string;
  displayName: string;
  timezone: string;
  bibleTranslation: Translation;
  onboardedAt: string | null;
};

export type ReminderSettings = {
  memoriesEnabled: boolean;
  memoryTime: string; // "07:00"
  dailyNudgeTime: string | null; // null = off
  emailDigest: boolean;
};

export type Session = { userId: string; email: string };

export const DEFAULT_REMINDERS: ReminderSettings = {
  memoriesEnabled: true,
  memoryTime: "07:00",
  dailyNudgeTime: null,
  emailDigest: false,
};

export function detectTimezone(): string {
  try {
    return Intl.DateTimeFormat().resolvedOptions().timeZone || "Africa/Lagos";
  } catch {
    return "Africa/Lagos";
  }
}

/* ------------------------------------------------------------------------ */
/* Preview mode: a local stand-in so screens can be used without a backend. */
/* ------------------------------------------------------------------------ */
const PREVIEW_KEY = "mwj-preview-account";

type PreviewStore = {
  session: Session | null;
  profile: Profile | null;
  reminders: ReminderSettings;
};

function readPreview(): PreviewStore {
  if (typeof window === "undefined") return { session: null, profile: null, reminders: DEFAULT_REMINDERS };
  try {
    const raw = window.localStorage.getItem(PREVIEW_KEY);
    if (raw) return JSON.parse(raw) as PreviewStore;
  } catch {
    /* fall through */
  }
  return { session: null, profile: null, reminders: DEFAULT_REMINDERS };
}

function writePreview(store: PreviewStore) {
  window.localStorage.setItem(PREVIEW_KEY, JSON.stringify(store));
  window.dispatchEvent(new Event("mwj-preview-change"));
}

/* ------------------------------------------------------------------------ */
/* Public API used by screens                                               */
/* ------------------------------------------------------------------------ */
export async function getSession(): Promise<Session | null> {
  if (!supabase) return readPreview().session;
  const { data } = await supabase.auth.getSession();
  const user = data.session?.user;
  return user ? { userId: user.id, email: user.email ?? "" } : null;
}

export function onSessionChange(cb: (s: Session | null) => void): () => void {
  if (!supabase) {
    const handler = () => cb(readPreview().session);
    window.addEventListener("mwj-preview-change", handler);
    return () => window.removeEventListener("mwj-preview-change", handler);
  }
  const { data } = supabase.auth.onAuthStateChange((_event, session) => {
    const user = session?.user;
    cb(user ? { userId: user.id, email: user.email ?? "" } : null);
  });
  return () => data.subscription.unsubscribe();
}

export type SendLinkResult = { ok: true } | { ok: false; message: string };

export async function sendMagicLink(email: string): Promise<SendLinkResult> {
  const clean = email.trim().toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(clean)) {
    return { ok: false, message: "Enter an email address like name@example.com." };
  }
  if (!supabase) {
    // Preview: sign straight in.
    const store = readPreview();
    const userId = store.session?.userId ?? crypto.randomUUID();
    writePreview({ ...store, session: { userId, email: clean } });
    return { ok: true };
  }
  const { error } = await supabase.auth.signInWithOtp({
    email: clean,
    options: { emailRedirectTo: `${window.location.origin}/auth/callback/` },
  });
  if (error) {
    if (error.status === 429) {
      return { ok: false, message: "Too many sign-in emails in a short time. Wait a minute, then try again." };
    }
    return { ok: false, message: "The sign-in email couldn't be sent. Check your connection and try again." };
  }
  return { ok: true };
}

export async function signInWithGoogle(): Promise<SendLinkResult> {
  if (!supabase) {
    const store = readPreview();
    writePreview({
      ...store,
      session: { userId: store.session?.userId ?? crypto.randomUUID(), email: "preview@example.com" },
    });
    return { ok: true };
  }
  const { error } = await supabase.auth.signInWithOAuth({
    provider: "google",
    options: { redirectTo: `${window.location.origin}/auth/callback/` },
  });
  return error ? { ok: false, message: "Google sign-in couldn't start. Check your connection and try again." } : { ok: true };
}

export async function signOut() {
  if (!supabase) {
    const store = readPreview();
    writePreview({ ...store, session: null });
    return;
  }
  await supabase.auth.signOut();
}

export async function getProfile(session: Session): Promise<Profile | null> {
  if (!supabase) {
    const store = readPreview();
    return (
      store.profile ?? {
        id: session.userId,
        email: session.email,
        displayName: "",
        timezone: detectTimezone(),
        bibleTranslation: "KJV",
        onboardedAt: null,
      }
    );
  }
  const { data, error } = await supabase
    .from("profiles")
    .select("id, display_name, timezone, bible_translation, onboarded_at")
    .eq("id", session.userId)
    .maybeSingle();
  if (error) throw error;
  if (!data) return null;
  return {
    id: data.id,
    email: session.email,
    displayName: data.display_name ?? "",
    timezone: data.timezone,
    bibleTranslation: data.bible_translation as Translation,
    onboardedAt: data.onboarded_at,
  };
}

export async function getReminders(session: Session): Promise<ReminderSettings> {
  if (!supabase) return readPreview().reminders;
  const { data, error } = await supabase
    .from("reminder_settings")
    .select("push_enabled, memory_time, daily_nudge_time, email_digest")
    .eq("user_id", session.userId)
    .maybeSingle();
  if (error) throw error;
  if (!data) return DEFAULT_REMINDERS;
  return {
    memoriesEnabled: data.push_enabled,
    memoryTime: String(data.memory_time).slice(0, 5),
    dailyNudgeTime: data.daily_nudge_time ? String(data.daily_nudge_time).slice(0, 5) : null,
    emailDigest: data.email_digest,
  };
}

export async function saveProfile(
  session: Session,
  changes: Partial<Pick<Profile, "displayName" | "timezone" | "bibleTranslation" | "onboardedAt">>,
) {
  if (!supabase) {
    const store = readPreview();
    const current = (await getProfile(session))!;
    writePreview({ ...store, profile: { ...current, ...changes } });
    return;
  }
  const row: Record<string, unknown> = {};
  if (changes.displayName !== undefined) row.display_name = changes.displayName.trim();
  if (changes.timezone !== undefined) row.timezone = changes.timezone;
  if (changes.bibleTranslation !== undefined) row.bible_translation = changes.bibleTranslation;
  if (changes.onboardedAt !== undefined) row.onboarded_at = changes.onboardedAt;
  const { error } = await supabase.from("profiles").update(row).eq("id", session.userId);
  if (error) throw error;
}

export async function saveReminders(session: Session, r: ReminderSettings) {
  if (!supabase) {
    writePreview({ ...readPreview(), reminders: r });
    return;
  }
  const { error } = await supabase
    .from("reminder_settings")
    .update({
      push_enabled: r.memoriesEnabled,
      memory_time: r.memoryTime,
      daily_nudge_time: r.dailyNudgeTime,
      email_digest: r.emailDigest,
    })
    .eq("user_id", session.userId);
  if (error) throw error;
}
