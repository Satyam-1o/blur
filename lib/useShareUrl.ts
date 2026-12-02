"use client";

import { useSyncExternalStore } from "react";

const noop = () => () => {};

/**
 * Hydration-safe current URL. The server renders an empty string, then the
 * client swaps in the real location without a mismatch warning.
 */
export function useShareUrl(): string {
  return useSyncExternalStore(
    noop,
    () => window.location.href,
    () => "",
  );
}