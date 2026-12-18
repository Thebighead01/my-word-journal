"use client";
import Link from "next/link";
import { useGuard } from "@/components/account-provider";
import { AppHeader } from "@/components/journal/app-header";

// Phase 1 placeholder: the editor, autosave and offline storage arrive in Phase 2.
export default function Write() {
  const { allowed } = useGuard("journal");
  if (!allowed) return <main className="min-h-dvh" aria-busy="true" />;
  return (
    <>
      <AppHeader />
      <main className="mx-auto max-w-3xl px-5 pt-10 sm:px-8">
        <h1 className="font-serif text-headline font-semibold text-ink">The editor comes in the next build</h1>
        <p className="mt-3 max-w-[52ch] text-ui text-ink-2">
          This is the Phase 1 test build: sign-in, onboarding and settings. Writing entries arrives in Phase 2.
        </p>
        <Link href="/today/" className="mt-6 inline-flex min-h-11 items-center font-semibold text-emerald underline underline-offset-4">
          Back to today
        </Link>
      </main>
    </>
  );
}
