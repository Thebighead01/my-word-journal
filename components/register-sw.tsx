"use client";
import { useEffect } from "react";

/** Registers the offline service worker in production builds. */
export function RegisterServiceWorker() {
  useEffect(() => {
    if (process.env.NODE_ENV !== "production" || !("serviceWorker" in navigator)) return;
    navigator.serviceWorker.register("/sw.js").catch(() => {
      /* offline support unavailable; the app still works online */
    });
  }, []);
  return null;
}
