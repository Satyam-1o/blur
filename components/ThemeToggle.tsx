"use client";

import { MoonIcon, SunIcon } from "@/components/ui/Icons";

const STORAGE_KEY = "blur.theme";

/**
 * No React state on purpose: the active theme lives on <html> (set before
 * paint by the inline script in the layout), so the icon switches with the
 * `dark:` variant and the click just flips the class. That keeps hydration
 * stable and avoids a setState-in-effect.
 */
export function ThemeToggle({ className = "" }: { className?: string }) {
  function toggle() {
    const root = document.documentElement;
    const next = root.classList.contains("dark") ? "light" : "dark";
    root.classList.toggle("dark", next === "dark");
    try {
      window.localStorage.setItem(STORAGE_KEY, next);
    } catch {
      /* storage may be unavailable (private mode) */
    }
  }

  return (
    <button
      type="button"
      onClick={toggle}
      aria-label="Toggle colour theme"
      title="Toggle light / dark"
      className={`inline-flex h-8 w-8 items-center justify-center border-2 border-edge bg-paper text-ink shadow-print-sm transition-colors hover:bg-butter hover:text-ink ${className}`}
    >
      <MoonIcon className="h-4 w-4 dark:hidden" />
      <SunIcon className="hidden h-4 w-4 dark:block" />
    </button>
  );
}