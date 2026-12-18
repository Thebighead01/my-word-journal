"use client";
import * as React from "react";
import { useRouter } from "next/navigation";
import {
  getProfile,
  getSession,
  onSessionChange,
  type Profile,
  type Session,
} from "@/lib/account";

type AccountState =
  | { status: "loading" }
  | { status: "signed-out" }
  | { status: "error"; message: string }
  | { status: "ready"; session: Session; profile: Profile };

const AccountContext = React.createContext<{
  state: AccountState;
  refresh: () => Promise<void>;
}>({ state: { status: "loading" }, refresh: async () => {} });

export function AccountProvider({ children }: { children: React.ReactNode }) {
  const [state, setState] = React.useState<AccountState>({ status: "loading" });

  const load = React.useCallback(async (session: Session | null) => {
    if (!session) return setState({ status: "signed-out" });
    try {
      const profile = await getProfile(session);
      if (!profile) return setState({ status: "error", message: "Your account is still being set up. Refresh in a moment." });
      setState({ status: "ready", session, profile });
    } catch {
      setState({ status: "error", message: "Your account couldn't load. Check your connection and try again." });
    }
  }, []);

  const refresh = React.useCallback(async () => load(await getSession()), [load]);

  React.useEffect(() => {
    let live = true;
    getSession().then((s) => {
      if (live) load(s);
    });
    const off = onSessionChange((s) => load(s));
    return () => {
      live = false;
      off();
    };
  }, [load]);

  return <AccountContext.Provider value={{ state, refresh }}>{children}</AccountContext.Provider>;
}

export function useAccount() {
  return React.useContext(AccountContext);
}

/**
 * Sends people to the right place: signed-out → welcome, not onboarded →
 * onboarding. Returns the account once the current screen may render.
 */
export function useGuard(need: "launch" | "signed-out" | "onboarding" | "journal") {
  const { state, refresh } = useAccount();
  const router = useRouter();

  const target =
    state.status === "signed-out"
      ? "/welcome/"
      : state.status === "ready"
        ? state.profile.onboardedAt
          ? "/today/"
          : "/onboarding/"
        : null;

  const allowed =
    (need === "signed-out" && state.status === "signed-out") ||
    (need === "onboarding" && state.status === "ready" && !state.profile.onboardedAt) ||
    (need === "journal" && state.status === "ready" && !!state.profile.onboardedAt);

  React.useEffect(() => {
    if (!allowed && target) router.replace(target);
  }, [allowed, target, router]);

  return { state, allowed, refresh };
}
