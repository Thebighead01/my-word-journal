"use client";
import { Check, CloudOff, HardDrive, RefreshCw, TriangleAlert } from "lucide-react";
import { cn } from "@/lib/utils";
import { useJournal, type SyncState } from "./sync-provider";

function describe(s: SyncState): { label: string; detail: string; tone: "ok" | "wait" | "warn" } {
  const n = "pending" in s ? s.pending : 0;
  const waiting = n === 1 ? "1 entry waiting" : `${n} entries waiting`;
  switch (s.kind) {
    case "local-only":
      return { label: "On this device", detail: "Preview mode: entries are kept in this browser only.", tone: "wait" };
    case "offline":
      return {
        label: n ? `Offline · ${waiting}` : "Offline",
        detail: "Your entries are saved on this phone and will back up when you're online.",
        tone: "wait",
      };
    case "syncing":
      return { label: "Backing up…", detail: "Sending your latest entries.", tone: "wait" };
    case "pending":
      return { label: `${waiting} to back up`, detail: "Saved on this phone. Backing up shortly.", tone: "wait" };
    case "error":
      return {
        label: "Backup paused",
        detail: `Saved on this phone. We couldn't reach the server and will try again in a minute.${n ? ` ${waiting}.` : ""}`,
        tone: "warn",
      };
    case "synced":
      return { label: "Backed up", detail: "Every entry is saved on this phone and in the cloud.", tone: "ok" };
  }
}

export function SyncStatus({ className }: { className?: string }) {
  const { sync } = useJournal();
  const d = describe(sync);
  const Icon =
    sync.kind === "synced" ? Check : sync.kind === "offline" ? CloudOff : sync.kind === "syncing" ? RefreshCw : sync.kind === "error" ? TriangleAlert : HardDrive;
  return (
    <p
      role="status"
      title={d.detail}
      className={cn(
        "inline-flex min-h-8 items-center gap-1.5 rounded-full px-3 text-caption font-medium",
        d.tone === "ok" && "bg-emerald-soft text-emerald",
        d.tone === "wait" && "bg-paper-sunk text-ink-2",
        d.tone === "warn" && "bg-marigold-soft text-ink",
        className,
      )}
    >
      <Icon aria-hidden className={cn("size-3.5", sync.kind === "syncing" && "animate-spin motion-reduce:animate-none")} />
      <span>{d.label}</span>
      <span className="sr-only">. {d.detail}</span>
    </p>
  );
}
