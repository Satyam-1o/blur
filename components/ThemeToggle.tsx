"use client";

import { MoonIcon, SunIcon } from "@/components/ui/Icons";

const STORAGE_KEY = "blur.theme";

/**
 * No React state on purpose: the active theme lives on <html> (set before
 * paint by the inline script in the layout), so the icon switches with the
 * `dark:` variant and the click just flips the class.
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
      className={`relative inline-flex h-9 w-9 items-center justify-center rounded-lg border border-line bg-surface text-muted transition duration-200 ease-settle hover:bg-subtle hover:text-fg active:scale-90 ${className}`}
    >
      <MoonIcon className="absolute h-4 w-4 rotate-0 opacity-100 transition duration-300 ease-settle dark:-rotate-90 dark:opacity-0" />
      <SunIcon className="absolute h-4 w-4 rotate-90 opacity-0 transition duration-300 ease-settle dark:rotate-0 dark:opacity-100" />
    </button>
  );
}
