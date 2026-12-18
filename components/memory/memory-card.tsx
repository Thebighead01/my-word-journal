"use client";
import { motion, useReducedMotion } from "motion/react";
import { cn } from "@/lib/utils";

type MemoryCardProps = {
  ago: string; // "1 year ago today"
  type: string; // "Word"
  body: string;
  received: string; // "Received 18 December 2025"
  className?: string;
  size?: "md" | "lg";
};

/**
 * A resurfaced entry: a bound page with the ribbon laid across it.
 * The page settles first; the ribbon draws down after it.
 */
export function MemoryCard({ ago, type, body, received, className, size = "md" }: MemoryCardProps) {
  const reduce = useReducedMotion();
  return (
    <motion.figure
      initial={reduce ? { opacity: 0 } : { opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={reduce ? { duration: 0.2 } : { type: "spring", bounce: 0, duration: 0.5 }}
      className={cn("page-card relative overflow-visible", size === "lg" ? "p-8 pr-14" : "p-5 pr-12", className)}
    >
      <motion.span
        aria-hidden
        className="ribbon right-6"
        initial={reduce ? { opacity: 0 } : { scaleY: 0 }}
        animate={reduce ? { opacity: 1 } : { scaleY: 1 }}
        transition={reduce ? { duration: 0.2, delay: 0.1 } : { type: "spring", bounce: 0, duration: 0.6, delay: 0.25 }}
      />
      <figcaption className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
        <span className="text-caption font-semibold uppercase tracking-[0.08em] text-hibiscus">{ago}</span>
        <span className="text-caption text-ink-3">{type}</span>
      </figcaption>
      <blockquote
        className={cn(
          "mt-3 font-serif text-ink",
          size === "lg" ? "text-headline leading-[1.25] tracking-[-0.012em]" : "text-title leading-[1.4]",
        )}
      >
        {body}
      </blockquote>
      <p className="mt-4 text-caption text-ink-3">{received}</p>
    </motion.figure>
  );
}
