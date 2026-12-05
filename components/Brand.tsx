import Link from "next/link";
import { ReelIcon } from "@/components/ui/Icons";

export function Brand({
  asLink = true,
  size = "md",
}: {
  asLink?: boolean;
  size?: "md" | "sm";
}) {
  const mark = (
    <span className="inline-flex items-center gap-2">
      <span
        className={`grid place-items-center rounded-lg bg-accent text-on-accent ${
          size === "sm" ? "h-7 w-7" : "h-8 w-8"
        }`}
      >
        <ReelIcon className={size === "sm" ? "h-4 w-4" : "h-5 w-5"} />
      </span>
      <span
        className={`font-semibold tracking-tight ${
          size === "sm" ? "text-base" : "text-lg"
        }`}
      >
        Blur<span className="text-accent">.</span>
      </span>
    </span>
  );

  if (!asLink) return mark;
  return (
    <Link href="/" aria-label="Blur home" className="inline-flex transition-opacity hover:opacity-80">
      {mark}
    </Link>
  );
}
