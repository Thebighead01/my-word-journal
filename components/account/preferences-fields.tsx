"use client";
import * as React from "react";
import { Field, Input, Select } from "@/components/ui/field";
import { ChoiceCards } from "@/components/ui/choice";
import { SwitchRow } from "@/components/ui/switch";
import type { ReminderSettings, Translation } from "@/lib/account";
import { useHydrated } from "@/lib/use-hydrated";
import { allTimezones, localTimeIn, tzLabel } from "./time-zone";

export function NameField({ value, onChange, autoFocus }: { value: string; onChange: (v: string) => void; autoFocus?: boolean }) {
  return (
    <Field id="display-name" label="Your name" hint="Only you see this. It's how the app greets you.">
      {(aria) => (
        <Input
          {...aria}
          autoComplete="given-name"
          autoCapitalize="words"
          maxLength={80}
          placeholder="For example, Adaeze"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          autoFocus={autoFocus}
        />
      )}
    </Field>
  );
}

export function TimezoneField({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  const zones = React.useMemo(() => allTimezones(), []);
  const now = useHydrated() ? new Date() : null;
  return (
    <Field
      id="timezone"
      label="Time zone"
      hint={now ? `It's ${localTimeIn(value, now)} there now. Memories arrive at 7 am in this time zone.` : undefined}
    >
      {(aria) => (
        <Select {...aria} value={value} onChange={(e) => onChange(e.target.value)}>
          {!zones.includes(value) && <option value={value}>{tzLabel(value)}</option>}
          {zones.map((z) => (
            <option key={z} value={z}>
              {tzLabel(z)}
            </option>
          ))}
        </Select>
      )}
    </Field>
  );
}

export function TranslationField({ value, onChange }: { value: Translation; onChange: (v: Translation) => void }) {
  return (
    <ChoiceCards<Translation>
      name="translation"
      legend="Bible translation"
      value={value}
      onChange={onChange}
      options={[
        {
          value: "KJV",
          title: "King James Version",
          badge: "KJV",
          detail: "The 1611 wording. Stored on your phone, so verses open without a connection.",
        },
        {
          value: "NIV",
          title: "New International Version",
          badge: "NIV",
          detail: "Modern English. Each verse needs a connection the first time you open it, then it's saved for 30 days.",
        },
      ]}
    />
  );
}

export function RemindersFields({ value, onChange }: { value: ReminderSettings; onChange: (v: ReminderSettings) => void }) {
  return (
    <div className="divide-y divide-rule">
      <SwitchRow
        id="memories"
        label="Memories"
        description="On the day an entry turns 3 months, 6 months or a year old, we'll bring it back to you. Nothing is sent on days with no memories."
        checked={value.memoriesEnabled}
        onChange={(memoriesEnabled) => onChange({ ...value, memoriesEnabled })}
      />
      <SwitchRow
        id="nudge"
        label="Daily reminder to write"
        description="A quiet prompt once a day: “What has God said to you today?”"
        checked={value.dailyNudgeTime !== null}
        onChange={(on) => onChange({ ...value, dailyNudgeTime: on ? "20:00" : null })}
      >
        {value.dailyNudgeTime !== null && (
          <div className="mt-4 max-w-48">
            <Field id="nudge-time" label="Remind me at">
              {(aria) => (
                <Input
                  {...aria}
                  type="time"
                  value={value.dailyNudgeTime ?? "20:00"}
                  onChange={(e) => onChange({ ...value, dailyNudgeTime: e.target.value || "20:00" })}
                />
              )}
            </Field>
          </div>
        )}
      </SwitchRow>
      <SwitchRow
        id="digest"
        label="Email me my memories too"
        description="A short email on days you have memories, in case notifications don't reach you."
        checked={value.emailDigest}
        onChange={(emailDigest) => onChange({ ...value, emailDigest })}
      />
    </div>
  );
}
