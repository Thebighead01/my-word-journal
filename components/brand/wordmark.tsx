import { cn } from "@/lib/utils";

/** A closed journal with its ribbon marker, plus the name in the reading serif. */
export function Mark({ className, onCover }: { className?: string; onCover?: boolean }) {
  return (
    <svg viewBox="0 0 24 30" aria-hidden className={cn("h-7 w-auto", className)}>
      <rect x="1" y="1" width="22" height="28" rx="2.5" ry="2.5" fill={onCover ? "var(--on-cover)" : "var(--emerald)"} />
      <rect x="1" y="1" width="4" height="28" rx="1.5" fill={onCover ? "var(--on-cover-2)" : "var(--emerald-hover)"} />
      <path d="M15 0h4v13l-2-1.8L15 13z" fill="var(--marigold)" />
    </svg>
  );
}

export function Wordmark({ className, onCover }: { className?: string; onCover?: boolean }) {
  return (
    <span className={cn("inline-flex items-center gap-2.5", className)}>
      <Mark onCover={onCover} />
      <span className={cn("font-serif text-title font-semibold tracking-[-0.01em]", onCover ? "text-on-cover" : "text-ink")}>My Word Journal</span>
    </span>
  );
}
