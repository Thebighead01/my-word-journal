"use client";
import { ENTRY_TYPES, TYPE_META, type EntryType } from "@/lib/entry-types";
import { cn } from "@/lib/utils";

/** The nine entry types as a scrollable row of chips (a radio group). */
export function TypePicker({ value, onChange }: { value: EntryType; onChange: (t: EntryType) => void }) {
  return (
    <fieldset className="-mx-5 min-w-0 sm:-mx-8">
      <legend className="sr-only">Entry type</legend>
      <div className="flex gap-2 overflow-x-auto px-5 pb-1 [scrollbar-width:none] [mask-image:linear-gradient(to_right,#000_calc(100%-2rem),transparent)] sm:px-8">
        {ENTRY_TYPES.map((t) => {
          const { label, icon: Icon, text } = TYPE_META[t];
          const on = t === value;
          return (
            <label
              key={t}
              className={cn(
                "relative flex min-h-11 shrink-0 cursor-pointer items-center gap-2 rounded-full border px-4 text-small font-semibold",
                "transition-[background-color,border-color,color] duration-[var(--duration-quick)]",
                "has-[:focus-visible]:outline has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-[var(--focus)]",
                on ? cn("border-current bg-paper-raised", text) : "border-rule bg-transparent text-ink-2 hover:border-rule-strong",
              )}
            >
              <input type="radio" name="entry-type" value={t} checked={on} onChange={() => onChange(t)} className="sr-only" />
              <Icon className="size-4" aria-hidden />
              {label}
            </label>
          );
        })}
      </div>
    </fieldset>
  );
}
