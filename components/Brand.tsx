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
    <span className="inline-flex items-center gap-2.5">
      <span
        className={`grid -rotate-3 place-items-center border-2 border-ink bg-flame text-paper shadow-[3px_3px_0_0_var(--color-ink)] ${
          size === "sm" ? "h-8 w-8" : "h-10 w-10"
        }`}
      >
        <ReelIcon className={size === "sm" ? "h-5 w-5" : "h-6 w-6"} />
      </span>
      <span
        className={`font-display leading-none tracking-[0.02em] ${
          size === "sm" ? "text-lg" : "text-[22px] sm:text-[25px]"
        }`}
      >
        BLIND REEL<span className="text-flame">.</span>
      </span>
    </span>
  );

  if (!asLink) return mark;
  return (
    <Link href="/" aria-label="Blind Reel home" className="inline-flex transition-opacity hover:opacity-80">
      {mark}
    </Link>
  );
}