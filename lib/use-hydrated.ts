import { useSyncExternalStore } from "react";

const noop = () => () => {};

/** False during the static prerender and first hydration pass, true after. */
export function useHydrated() {
  return useSyncExternalStore(noop, () => true, () => false);
}
