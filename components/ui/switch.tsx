"use client";
import { cn } from "@/lib/utils";

type SwitchRowProps = {
  id: string;
  label: string;
  description?: string;
  checked: boolean;
  onChange: (next: boolean) => void;
  children?: React.ReactNode;
};

/** A labelled on/off row. The whole row is the tap target. */
export function SwitchRow({ id, label, description, checked, onChange, children }: SwitchRowProps) {
  const descId = description ? `${id}-desc` : undefined;
  return (
    <div className="py-4">
      <div className="flex items-start gap-4">
        <div className="flex-1 min-w-0">
          <label htmlFor={id} className="block text-ui font-semibold text-ink cursor-pointer">
            {label}
          </label>
          {description && (
            <p id={descId} className="mt-1 text-small text-ink-2">
              {description}
            </p>
          )}
        </div>
        <button
          id={id}
          type="button"
          role="switch"
          aria-checked={checked}
          aria-describedby={descId}
          onClick={() => onChange(!checked)}
          className={cn(
            "relative shrink-0 h-11 w-[3.75rem] rounded-full",
            "before:absolute before:inset-x-0 before:top-1/2 before:-translate-y-1/2 before:h-8 before:rounded-full",
            "before:transition-colors before:duration-[var(--duration-quick)]",
            checked ? "before:bg-emerald" : "before:bg-rule-strong",
          )}
        >
          <span
            aria-hidden
            className={cn(
              "absolute top-1/2 left-1 size-6 -translate-y-1/2 rounded-full bg-white shadow-[var(--shadow-1)]",
              "transition-transform duration-[var(--duration-calm)] ease-[var(--ease-out-soft)]",
              checked ? "translate-x-[1.75rem]" : "translate-x-0",
            )}
          />
        </button>
      </div>
      {children}
    </div>
  );
}
