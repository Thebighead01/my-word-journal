import { clsx, type ClassValue } from "clsx";
import { extendTailwindMerge } from "tailwind-merge";

// Teach tailwind-merge our type scale, so `text-title` (a size) is never
// mistaken for a colour and allowed to remove `text-ink`.
const twMerge = extendTailwindMerge({
  extend: {
    theme: {
      text: ["caption", "small", "ui", "read", "title", "headline", "display"],
    },
  },
});

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}
