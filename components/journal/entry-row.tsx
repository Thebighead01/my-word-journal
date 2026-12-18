"use client";
import Link from "next/link";
import { excerpt, headline } from "@/lib/db/entries";
import type { LocalEntry } from "@/lib/db/local";
import { TYPE_META } from "@/lib/entry-types";
import { cn } from "@/lib/utils";
import { isPreviewMode } from "@/lib/supabase/client";

export function entryDay(iso: string, timeZone: string) {
  return new Intl.DateTimeFormat("en-GB", { timeZone, weekday: "short", day: "numeric", month: "short" }).format(new Date(iso));
}

/** One entry in a list: a page edge in the type's colour, its type, date, headline and a line of text. */
export function EntryRow({ entry, href, timeZone, selected }: { entry: LocalEntry; href: string; timeZone: string; selected?: boolean }) {
  const meta = TYPE_META[entry.type];
  const Icon = meta.icon;
  const title = headline(entry) || "Untitled";
  const more = excerpt(entry);
  return (
    <Link
      href={href}
      aria-current={selected ? "true" : undefined}
      className={cn(
        "group relative block rounded-[var(--radius-spine)_var(--radius-fore)_var(--radius-fore)_var(--radius-spine)] py-4 pl-5 pr-4",
        "transition-colors duration-[var(--duration-quick)] hover:bg-paper-raised",
        selected && "bg-paper-raised shadow-[var(--shadow-1)]",
      )}
    >
      <span aria-hidden className={cn("absolute inset-y-4 left-0 w-[3px] rounded-full", meta.bg)} />
      <span className="flex items-center gap-2 text-caption">
        <span className={cn("inline-flex items-center gap-1.5 font-semibold", meta.text)}>
          <Icon className="size-3.5" aria-hidden />
          {meta.label}
        </span>
        <span className="text-ink-3">· {entryDay(entry.entryAt, timeZone)}</span>
        {entry.dirty === 1 && !isPreviewMode && <span className="ml-auto text-ink-3">Not backed up yet</span>}
      </span>
      <span className={cn("mt-1.5 line-clamp-2 block font-serif text-title leading-snug text-ink", !headline(entry) && "italic text-ink-3")}>{title}</span>
      {more && <span className="mt-1 line-clamp-2 block text-small text-ink-2">{more}</span>}
    </Link>
  );
}
