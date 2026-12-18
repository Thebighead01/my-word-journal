"use client";
import { useGuard } from "@/components/account-provider";
import { Mark } from "@/components/brand/wordmark";

/** Launch screen: decides where to go, shows the mark while it does. */
export default function Launch() {
  const { state, refresh } = useGuard("launch");
  if (state.status === "error") {
    return (
      <main className="grid min-h-dvh place-items-center p-6 text-center">
        <div className="max-w-sm">
          <p className="text-ui text-ink">{state.message}</p>
          <button onClick={refresh} className="mt-4 min-h-11 px-4 font-semibold text-emerald underline underline-offset-4">
            Try again
          </button>
        </div>
      </main>
    );
  }
  return (
    <main className="grid min-h-dvh place-items-center" aria-busy="true" aria-label="Opening your journal">
      <Mark className="h-10 animate-pulse" />
    </main>
  );
}
