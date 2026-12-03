"use client";

import { useState } from "react";
import { CheckIcon, CopyIcon } from "@/components/ui/Icons";

interface CopyFieldProps {
  value: string;
  label?: string;
  hint?: string;
  className?: string;
  truncate?: boolean;
  buttonLabel?: string;
}

export function CopyField({
  value,
  label,
  hint,
  className = "",
  truncate = true,
  buttonLabel = "Copy",
}: CopyFieldProps) {
  const [copied, setCopied] = useState(false);

  async function copy() {
    try {
      await navigator.clipboard.writeText(value);
    } catch {
      // Fallback for insecure contexts / older browsers.
      const el = document.createElement("textarea");
      el.value = value;
      el.style.position = "fixed";
      el.style.opacity = "0";
      document.body.appendChild(el);
      el.select();
      document.execCommand("copy");
      document.body.removeChild(el);
    }
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1800);
  }

  return (
    <div className={className}>
      {label && (
        <div className="mb-1.5 font-mono text-[10px] font-bold uppercase tracking-[0.16em] text-ink-soft">
          {label}
        </div>
      )}
      <div className="flex items-stretch gap-2">
        <div
          className={`min-w-0 flex-1 border-2 border-edge bg-paper px-3 py-2.5 font-mono text-xs leading-relaxed text-ink ${
            truncate ? "truncate" : "break-all"
          }`}
          title={value}
        >
          {value}
        </div>
        <button
          type="button"
          onClick={copy}
          className={`btn-press flex shrink-0 items-center gap-1.5 border-2 border-edge px-3 text-xs font-bold uppercase tracking-[0.08em] ${
            copied
              ? "bg-good text-paper"
              : "bg-butter text-ink shadow-print-sm hover:bg-flame hover:text-paper"
          }`}
          aria-label="Copy to clipboard"
        >
          {copied ? <CheckIcon className="h-4 w-4" /> : <CopyIcon className="h-4 w-4" />}
          <span className="hidden sm:inline">{copied ? "Copied" : buttonLabel}</span>
        </button>
      </div>
      {hint && <p className="mt-2 text-xs leading-relaxed text-ink-soft">{hint}</p>}
    </div>
  );
}