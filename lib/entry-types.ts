import { BookOpen, Eye, Feather, Flame, HandHeart, Megaphone, Moon, PenLine, Quote, type LucideIcon } from "lucide-react";

export const ENTRY_TYPES = [
  "word", "prophecy", "scripture", "dream", "vision", "prayer", "meditation", "testimony", "other",
] as const;

export type EntryType = (typeof ENTRY_TYPES)[number];

/** Types that can later be marked "Fulfilled" (Phase 4). */
export const PROMISE_TYPES: EntryType[] = ["prophecy", "word", "dream", "vision"];

export const TYPE_META: Record<EntryType, { label: string; icon: LucideIcon; text: string; bg: string; prompt: string }> = {
  word:       { label: "Word",       icon: Quote,     text: "text-type-word",       bg: "bg-type-word",       prompt: "What did you hear?" },
  prophecy:   { label: "Prophecy",   icon: Flame,     text: "text-type-prophecy",   bg: "bg-type-prophecy",   prompt: "Who spoke it, and what was said?" },
  scripture:  { label: "Scripture",  icon: BookOpen,  text: "text-type-scripture",  bg: "bg-type-scripture",  prompt: "Which passage stood out, and why?" },
  dream:      { label: "Dream",      icon: Moon,      text: "text-type-dream",      bg: "bg-type-dream",      prompt: "Write the dream down before it fades." },
  vision:     { label: "Vision",     icon: Eye,       text: "text-type-vision",     bg: "bg-type-vision",     prompt: "What did you see?" },
  prayer:     { label: "Prayer",     icon: HandHeart, text: "text-type-prayer",     bg: "bg-type-prayer",     prompt: "What are you asking God for?" },
  meditation: { label: "Meditation", icon: Feather,   text: "text-type-meditation", bg: "bg-type-meditation", prompt: "What are you turning over in your heart?" },
  testimony:  { label: "Testimony",  icon: Megaphone, text: "text-type-testimony",  bg: "bg-type-testimony",  prompt: "What has God done?" },
  other:      { label: "Other",      icon: PenLine,   text: "text-type-other",      bg: "bg-type-other",      prompt: "Write it down." },
};
