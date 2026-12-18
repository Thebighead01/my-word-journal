import { isPreviewMode } from "@/lib/supabase/client";

export function PreviewBanner() {
  if (!isPreviewMode) return null;
  return (
    <p className="bg-marigold-soft px-4 py-2 text-center text-caption text-ink">
      Preview mode: not connected to a server. What you enter stays in this browser.
    </p>
  );
}
