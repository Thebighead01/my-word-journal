"use client";
import { cn } from "@/lib/utils";

type Option<T extends string> = { value: T; title: string; detail: string; badge?: string };

/** Radio group drawn as page cards. Arrow keys move between options (native radios). */
export function ChoiceCards<T extends string>({
  name,
  legend,
  options,
  value,
  onChange,
}: {
  name: string;
  legend: string;
  options: Option<T>[];
  value: T;
  onChange: (v: T) => void;
}) {
  return (
    <fieldset className="flex flex-col gap-3">
      <legend className="sr-only">{legend}</legend>
      {options.map((o) => {
        const selected = o.value === value;
        return (
          <label
            key={o.value}
            className={cn(
              "page-card relative flex cursor-pointer items-start gap-4 p-4 pr-5",
              "transition-[border-color,box-shadow] duration-[var(--duration-quick)]",
              "has-[:focus-visible]:outline has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-[var(--focus)] has-[:focus-visible]:outline-offset-2",
              selected && "border-emerald shadow-[0_0_0_1px_var(--emerald)]",
            )}
          >
            <input
              type="radio"
              name={name}
              value={o.value}
              checked={selected}
              onChange={() => onChange(o.value)}
              className="sr-only"
            />
            <span
              aria-hidden
              className={cn(
                "mt-0.5 grid size-6 shrink-0 place-items-center rounded-full border-2",
                selected ? "border-emerald" : "border-rule-strong",
              )}
            >
              <span className={cn("size-3 rounded-full bg-emerald transition-transform duration-[var(--duration-quick)]", selected ? "scale-100" : "scale-0")} />
            </span>
            <span className="flex-1">
              <span className="flex flex-wrap items-baseline gap-x-2">
                <span className="font-serif text-title text-ink">{o.title}</span>
                {o.badge && <span className="text-caption font-semibold text-ink-3">{o.badge}</span>}
              </span>
              <span className="mt-1 block text-small text-ink-2">{o.detail}</span>
            </span>
          </label>
        );
      })}
    </fieldset>
  );
}
