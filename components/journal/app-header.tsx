"use client";
import Link from "next/link";
import { Settings } from "lucide-react";
import { Wordmark } from "@/components/brand/wordmark";
import { buttonVariants } from "@/components/ui/button";

export function AppHeader() {
  return (
    <header className="mx-auto flex h-16 w-full max-w-3xl items-center px-5 sm:px-8">
      <Link href="/today/" className="-ml-1 inline-flex min-h-11 items-center rounded-md p-1" aria-label="My Word Journal, today">
        <Wordmark />
      </Link>
      <Link href="/settings/" className={buttonVariants({ variant: "quiet", size: "icon", className: "ml-auto -mr-2" })} aria-label="Settings">
        <Settings />
      </Link>
    </header>
  );
}
