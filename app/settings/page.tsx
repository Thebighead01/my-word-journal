"use client";
import * as React from "react";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { useGuard } from "@/components/account-provider";
import { Button, buttonVariants } from "@/components/ui/button";
import { NameField, RemindersFields, TimezoneField, TranslationField } from "@/components/account/preferences-fields";
import { cn } from "@/lib/utils";
import {
  DEFAULT_REMINDERS,
  getReminders,
  saveProfile,
  saveReminders,
  signOut,
  type Profile,
  type ReminderSettings,
  type Session,
  type Translation,
} from "@/lib/account";

type Theme = "system" | "light" | "dark";

function applyTheme(t: Theme) {
  const root = document.documentElement;
  if (t === "system") {
    delete root.dataset.theme;
    localStorage.removeItem("mwj-theme");
  } else {
    root.dataset.theme = t;
    localStorage.setItem("mwj-theme", t);
  }
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  const id = title.toLowerCase().replace(/\s+/g, "-");
  return (
    <section aria-labelledby={id} className="border-t border-rule py-8 first:border-t-0 first:pt-0">
      <h2 id={id} className="mb-5 font-serif text-title font-semibold text-ink">
        {title}
      </h2>
      {children}
    </section>
  );
}

export default function SettingsPage() {
  const { state, allowed, refresh } = useGuard("journal");
  const [reminders, setReminders] = React.useState<ReminderSettings | null>(null);
  const session = state.status === "ready" ? state.session : null;

  React.useEffect(() => {
    if (!session) return;
    let live = true;
    getReminders(session)
      .catch(() => DEFAULT_REMINDERS)
      .then((r) => {
        if (live) setReminders(r);
      });
    return () => {
      live = false;
    };
  }, [session]);

  if (!allowed || state.status !== "ready" || !reminders) {
    return (
      <main className="mx-auto max-w-2xl px-5 pt-24" aria-busy="true" aria-label="Loading settings">
        <div className="h-9 w-40 animate-pulse rounded-md bg-paper-sunk" />
      </main>
    );
  }
  return <SettingsForm session={state.session} profile={state.profile} initialReminders={reminders} onSaved={refresh} />;
}

function SettingsForm({
  session,
  profile,
  initialReminders,
  onSaved,
}: {
  session: Session;
  profile: Profile;
  initialReminders: ReminderSettings;
  onSaved: () => Promise<void>;
}) {
  const [name, setName] = React.useState(profile.displayName);
  const [timezone, setTimezone] = React.useState(profile.timezone);
  const [translation, setTranslation] = React.useState<Translation>(profile.bibleTranslation);
  const [reminders, setReminders] = React.useState<ReminderSettings>(initialReminders);
  const [theme, setTheme] = React.useState<Theme>(() => {
    const saved = typeof window === "undefined" ? null : localStorage.getItem("mwj-theme");
    return saved === "light" || saved === "dark" ? saved : "system";
  });
  const [status, setStatus] = React.useState<"idle" | "saving" | "saved" | "error">("idle");

  async function save(e: React.FormEvent) {
    e.preventDefault();
    setStatus("saving");
    try {
      await saveProfile(session, { displayName: name, timezone, bibleTranslation: translation });
      await saveReminders(session, reminders);
      await onSaved();
      setStatus("saved");
    } catch {
      setStatus("error");
    }
  }

  return (
    <main className="mx-auto w-full max-w-2xl px-5 pb-16 sm:px-8">
      <header className="flex h-16 items-center">
        <Link href="/today/" className={buttonVariants({ variant: "quiet", size: "icon", className: "-ml-3" })} aria-label="Back to today">
          <ArrowLeft />
        </Link>
      </header>
      <h1 className="pb-8 pt-2 font-serif text-headline font-semibold text-ink">Settings</h1>

      <form onSubmit={save} onChange={() => setStatus("idle")}>
        <Section title="You">
          <div className="flex flex-col gap-6">
            <NameField value={name} onChange={(v) => { setName(v); setStatus("idle"); }} />
            <TimezoneField value={timezone} onChange={(v) => { setTimezone(v); setStatus("idle"); }} />
          </div>
        </Section>
        <Section title="Bible">
          <TranslationField value={translation} onChange={(v) => { setTranslation(v); setStatus("idle"); }} />
        </Section>
        <Section title="Reminders">
          <RemindersFields value={reminders} onChange={(v) => { setReminders(v); setStatus("idle"); }} />
        </Section>

        <div className="sticky bottom-0 -mx-5 flex items-center gap-4 border-t border-rule bg-paper px-5 py-4 safe-bottom sm:-mx-8 sm:px-8">
          <Button type="submit" disabled={status === "saving"}>
            {status === "saving" ? "Saving…" : "Save changes"}
          </Button>
          <p role="status" className={cn("text-small", status === "error" ? "font-medium text-danger" : "text-ink-2")}>
            {status === "saved" && "Saved"}
            {status === "error" && "Changes couldn't be saved. Check your connection and try again."}
          </p>
        </div>
      </form>

      <Section title="Appearance">
        <fieldset>
          <legend className="sr-only">Theme</legend>
          <div className="inline-flex rounded-[var(--radius-control)] border border-rule-strong bg-paper-sunk p-1">
            {(["system", "light", "dark"] as Theme[]).map((t) => (
              <label
                key={t}
                className={cn(
                  "flex min-h-11 cursor-pointer items-center rounded-[calc(var(--radius-control)-4px)] px-4 text-small font-semibold",
                  "has-[:focus-visible]:outline has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-[var(--focus)]",
                  theme === t ? "bg-paper-raised text-ink shadow-[var(--shadow-1)]" : "text-ink-2",
                )}
              >
                <input type="radio" name="theme" value={t} checked={theme === t} onChange={() => { setTheme(t); applyTheme(t); }} className="sr-only" />
                {t === "system" ? "Match my phone" : t === "light" ? "Light" : "Dark"}
              </label>
            ))}
          </div>
        </fieldset>
      </Section>

      <Section title="Account">
        <p className="text-small text-ink-2">
          Signed in as <span className="font-semibold text-ink">{profile.email}</span>
        </p>
        <p className="mt-3 max-w-[52ch] text-small text-ink-2">
          Your entries are private. Staff can&rsquo;t read your entries in the app, and they&rsquo;re never sold or used
          for ads.
        </p>
        <Button variant="secondary" className="mt-5" onClick={() => signOut()}>
          Sign out
        </Button>
      </Section>
    </main>
  );
}
