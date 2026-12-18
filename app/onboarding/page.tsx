"use client";
import * as React from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { ArrowLeft } from "lucide-react";
import { useGuard } from "@/components/account-provider";
import { Mark } from "@/components/brand/wordmark";
import { Button } from "@/components/ui/button";
import { NameField, RemindersFields, TimezoneField, TranslationField } from "@/components/account/preferences-fields";
import {
  DEFAULT_REMINDERS,
  detectTimezone,
  saveProfile,
  saveReminders,
  type ReminderSettings,
  type Session,
  type Translation,
} from "@/lib/account";

const STEPS = ["name", "timezone", "translation", "reminders"] as const;
type Step = (typeof STEPS)[number];

const COPY: Record<Step, { title: string; lead: string }> = {
  name: { title: "What should we call you?", lead: "Just a first name is fine." },
  timezone: { title: "Where are you?", lead: "We found your time zone from this device. Change it if it's wrong." },
  translation: { title: "Which Bible do you read?", lead: "Scripture you mention in an entry opens in this translation. You can change it later." },
  reminders: { title: "How should we remind you?", lead: "You can change these any time in Settings." },
};

export default function Onboarding() {
  const { state, allowed, refresh } = useGuard("onboarding");
  if (!allowed || state.status !== "ready") return <main className="min-h-dvh" aria-busy="true" />;
  return <OnboardingForm session={state.session} initialName={state.profile.displayName} onDone={refresh} />;
}

function OnboardingForm({ session, initialName, onDone }: { session: Session; initialName: string; onDone: () => Promise<void> }) {
  const reduce = useReducedMotion();
  const [index, setIndex] = React.useState(0);
  const [direction, setDirection] = React.useState(1);
  const [name, setName] = React.useState(initialName);
  const [timezone, setTimezone] = React.useState(detectTimezone);
  const [translation, setTranslation] = React.useState<Translation>("KJV");
  const [reminders, setReminders] = React.useState<ReminderSettings>(DEFAULT_REMINDERS);
  const [saving, setSaving] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);
  const headingRef = React.useRef<HTMLHeadingElement>(null);

  const step = STEPS[index];
  const isLast = index === STEPS.length - 1;

  function go(delta: number) {
    setError(null);
    setDirection(delta);
    setIndex((i) => Math.min(Math.max(i + delta, 0), STEPS.length - 1));
    requestAnimationFrame(() => headingRef.current?.focus());
  }

  async function finish() {
    setSaving(true);
    setError(null);
    try {
      await saveReminders(session, reminders);
      await saveProfile(session, {
        displayName: name,
        timezone,
        bibleTranslation: translation,
        onboardedAt: new Date().toISOString(),
      });
      await onDone();
    } catch {
      setSaving(false);
      setError("Your settings couldn't be saved. Check your connection and try again.");
    }
  }

  function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (step === "name" && !name.trim()) {
      setError("Enter a name, even just an initial.");
      return;
    }
    if (isLast) finish();
    else go(1);
  }

  const slide = reduce
    ? { initial: { opacity: 0 }, animate: { opacity: 1 }, exit: { opacity: 0 } }
    : {
        initial: { opacity: 0, x: 32 * direction },
        animate: { opacity: 1, x: 0 },
        exit: { opacity: 0, x: -32 * direction },
      };

  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-xl flex-col px-5 sm:px-8">
      <header className="flex h-16 items-center gap-2">
        {index > 0 ? (
          <Button variant="quiet" size="icon" className="-ml-3" onClick={() => go(-1)} aria-label="Back">
            <ArrowLeft />
          </Button>
        ) : (
          <Mark className="h-6" />
        )}
        <p className="ml-auto text-caption font-medium text-ink-3" aria-live="polite">
          Step {index + 1} of {STEPS.length}
        </p>
      </header>
      <div className="h-1 w-full overflow-hidden rounded-full bg-paper-sunk" aria-hidden>
        <motion.div
          className="h-full rounded-full bg-emerald"
          animate={{ width: `${((index + 1) / STEPS.length) * 100}%` }}
          transition={reduce ? { duration: 0 } : { type: "spring", bounce: 0, duration: 0.4 }}
        />
      </div>

      <form onSubmit={onSubmit} noValidate className="flex flex-1 flex-col">
        <AnimatePresence mode="wait" initial={false}>
          <motion.section
            key={step}
            {...slide}
            transition={reduce ? { duration: 0.15 } : { type: "spring", bounce: 0, duration: 0.35 }}
            className="flex flex-1 flex-col pt-10 sm:pt-14"
          >
            <h1 ref={headingRef} tabIndex={-1} className="font-serif text-headline font-semibold text-ink focus:outline-none">
              {COPY[step].title}
            </h1>
            <p className="mt-3 text-ui text-ink-2">{COPY[step].lead}</p>

            <div className="mt-8">
              {step === "name" && <NameField value={name} onChange={setName} autoFocus />}
              {step === "timezone" && <TimezoneField value={timezone} onChange={setTimezone} />}
              {step === "translation" && <TranslationField value={translation} onChange={setTranslation} />}
              {step === "reminders" && <RemindersFields value={reminders} onChange={setReminders} />}
            </div>

            {step === "name" && (
              <aside className="mt-auto pt-10 text-small text-ink-2">
                <p className="border-l-2 border-marigold pl-4">
                  This journal exists because years of entries were lost with one stolen phone. Everything you write
                  here is saved on your phone and backed up as you type.
                </p>
              </aside>
            )}
          </motion.section>
        </AnimatePresence>

        <div className="sticky bottom-0 -mx-5 mt-8 bg-paper px-5 pb-5 pt-3 safe-bottom sm:-mx-8 sm:px-8">
          {error && (
            <p role="alert" className="mb-3 text-small font-medium text-danger">
              {error}
            </p>
          )}
          <Button type="submit" block disabled={saving}>
            {isLast ? (saving ? "Opening your journal…" : "Open my journal") : "Continue"}
          </Button>
        </div>
      </form>
    </main>
  );
}
