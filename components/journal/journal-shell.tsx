"use client";
import * as React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { House, LibraryBig, PenLine, Settings } from "lucide-react";
import { useGuard } from "@/components/account-provider";
import { Wordmark } from "@/components/brand/wordmark";
import { cn } from "@/lib/utils";
import type { Profile } from "@/lib/account";
import { SyncProvider } from "./sync-provider";
import { SyncStatus } from "./sync-status";

const NAV = [
  { href: "/today/", label: "Today", icon: House },
  { href: "/timeline/", label: "Timeline", icon: LibraryBig },
  { href: "/settings/", label: "Settings", icon: Settings },
];

const ProfileContext = React.createContext<Profile | null>(null);
export const useProfile = () => React.useContext(ProfileContext)!;

/**
 * Everything behind sign-in: the guard, the on-phone database and sync,
 * navigation (bottom bar on phones, a left rail from 1024px) and toasts.
 */
export function JournalShell({
  children,
  wide,
  hideNavOnMobile,
}: {
  children: React.ReactNode;
  wide?: boolean;
  hideNavOnMobile?: boolean;
}) {
  const { state, allowed } = useGuard("journal");
  const path = usePathname();

  if (!allowed || state.status !== "ready") {
    return (
      <div className="mx-auto max-w-3xl px-5 pt-24" aria-busy="true" aria-label="Opening your journal">
        <div className="h-9 w-64 animate-pulse rounded-md bg-paper-sunk" />
        <div className="mt-10 h-40 animate-pulse rounded-[var(--radius-fore)] bg-paper-sunk" />
      </div>
    );
  }

  const isActive = (href: string) => path === href || (href === "/timeline/" && (path.startsWith("/entry") || path.startsWith("/bin")));

  return (
    <ProfileContext.Provider value={state.profile}>
      <SyncProvider userId={state.session.userId}>
          <div className="lg:grid lg:min-h-dvh lg:grid-cols-[15rem_1fr]">
            {/* Desktop rail */}
            <aside className="sticky top-0 hidden h-dvh flex-col border-r border-rule bg-paper-sunk px-4 py-6 lg:flex">
              <Link href="/today/" className="inline-flex min-h-11 items-center px-2" aria-label="My Word Journal, today">
                <Wordmark />
              </Link>
              <Link
                href="/entry/?new=1"
                className="mt-8 inline-flex min-h-12 items-center justify-center gap-2 rounded-[var(--radius-control)] bg-emerald px-4 font-semibold text-on-emerald transition-transform hover:bg-emerald-hover active:scale-[0.97]"
              >
                <PenLine className="size-5" aria-hidden />
                Write
              </Link>
              <nav aria-label="Main" className="mt-6 flex flex-col gap-1">
                {NAV.map(({ href, label, icon: Icon }) => (
                  <Link
                    key={href}
                    href={href}
                    aria-current={isActive(href) ? "page" : undefined}
                    className={cn(
                      "flex min-h-11 items-center gap-3 rounded-[var(--radius-control)] px-3 text-ui font-medium text-ink-2 hover:bg-paper-raised hover:text-ink",
                      isActive(href) && "bg-paper-raised text-ink shadow-[var(--shadow-1)]",
                    )}
                  >
                    <Icon className="size-5" aria-hidden />
                    {label}
                  </Link>
                ))}
              </nav>
              <div className="mt-auto px-1">
                <SyncStatus />
              </div>
            </aside>

            <div className={cn("min-w-0", !hideNavOnMobile && "pb-[calc(4.5rem+env(safe-area-inset-bottom))] lg:pb-0")}>
              {/* Phone header */}
              {!hideNavOnMobile && (
                <header className="flex h-16 items-center justify-between px-5 sm:px-8 lg:hidden">
                  <Link href="/today/" className="inline-flex min-h-11 items-center" aria-label="My Word Journal, today">
                    <Wordmark />
                  </Link>
                  <SyncStatus />
                </header>
              )}
              <div className={cn("mx-auto w-full", wide ? "" : "max-w-3xl")}>{children}</div>
            </div>
          </div>

          {/* Phone tab bar */}
          {!hideNavOnMobile && (
            <nav
              aria-label="Main"
              className="fixed inset-x-0 bottom-0 z-40 border-t border-rule bg-paper/95 backdrop-blur-md safe-bottom lg:hidden"
            >
              <ul className="mx-auto grid h-16 max-w-md grid-cols-4 items-center px-2">
                {NAV.slice(0, 2).map(({ href, label, icon: Icon }) => (
                  <TabLink key={href} href={href} label={label} Icon={Icon} active={isActive(href)} />
                ))}
                <li className="flex justify-center">
                  <Link
                    href="/entry/?new=1"
                    aria-label="Write a new entry"
                    className="grid size-12 place-items-center rounded-full bg-emerald text-on-emerald shadow-[var(--shadow-2)] transition-transform active:scale-[0.94]"
                  >
                    <PenLine className="size-6" aria-hidden />
                  </Link>
                </li>
                <TabLink href="/settings/" label="Settings" Icon={Settings} active={isActive("/settings/")} />
              </ul>
            </nav>
          )}
      </SyncProvider>
    </ProfileContext.Provider>
  );
}

function TabLink({ href, label, Icon, active }: { href: string; label: string; Icon: typeof House; active: boolean }) {
  return (
    <li className="flex justify-center">
      <Link
        href={href}
        aria-current={active ? "page" : undefined}
        className={cn("flex min-h-12 min-w-16 flex-col items-center justify-center gap-0.5 text-[0.6875rem] font-semibold", active ? "text-emerald" : "text-ink-3")}
      >
        <Icon className="size-5" aria-hidden />
        {label}
      </Link>
    </li>
  );
}
