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
      {label && <div className="label mb-2">{label}</div>}
      <div className="flex items-stretch gap-2">
        <div
          className={`min-w-0 flex-1 rounded-xl border border-line bg-subtle px-3.5 py-2.5 text-xs leading-relaxed text-muted ${
            truncate ? "truncate" : "break-all"
          }`}
          title={value}
        >
          {value}
        </div>
        <button
          type="button"
          onClick={copy}
          className={`btn-sm shrink-0 ${
            copied ? "btn-primary" : "btn-secondary"
          }`}
          aria-label="Copy to clipboard"
        >
          {copied ? <CheckIcon className="h-4 w-4" /> : <CopyIcon className="h-4 w-4" />}
          <span className="hidden sm:inline">{copied ? "Copied" : buttonLabel}</span>
        </button>
      </div>
      {hint && <p className="mt-2 text-xs leading-relaxed text-muted">{hint}</p>}
    </div>
  );
}
