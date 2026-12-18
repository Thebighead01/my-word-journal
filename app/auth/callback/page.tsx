"use client";
import Link from "next/link";
import { useAccount, useGuard } from "@/components/account-provider";
import { Mark } from "@/components/brand/wordmark";
import { useHydrated } from "@/lib/use-hydrated";

function linkFailed() {
  const params = new URLSearchParams(window.location.search + window.location.hash.replace(/^#/, "&"));
  return Boolean(params.get("error") || params.get("error_description"));
}

/** Magic-link and Google return here. supabase-js exchanges the code on load. */
export default function AuthCallback() {
  useGuard("launch");
  const { state } = useAccount();
  const hydrated = useHydrated();
  const linkError = hydrated && linkFailed();

  if (linkError || state.status === "signed-out") {
    return (
      <main className="grid min-h-dvh place-items-center p-6">
        <div className="page-card max-w-sm p-6">
          <h1 className="font-serif text-title font-semibold text-ink">This sign-in link didn&rsquo;t work</h1>
          <p className="mt-2 text-ui text-ink-2">
            Links expire after an hour and work only once. Request a new one and open it on this device.
          </p>
          <Link href="/welcome/" className="mt-5 inline-flex min-h-11 items-center font-semibold text-emerald underline underline-offset-4">
            Get a new sign-in link
          </Link>
        </div>
      </main>
    );
  }

  return (
    <main className="grid min-h-dvh place-items-center" aria-busy="true">
      <div className="flex flex-col items-center gap-4">
        <Mark className="h-10 animate-pulse" />
        <p className="text-small text-ink-2">Signing you in…</p>
      </div>
    </main>
  );
}
