/* eslint-disable @next/next/no-img-element */
"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { posterUrl } from "@/lib/movies";
import { FilmIcon } from "@/components/ui/Icons";

interface PosterProps {
  posterPath: string;
  title: string;
  /** 0 = fully blurred (start), 1 = fully sharp (time up). */
  progress?: number;
  revealed?: boolean;
  className?: string;
  onError?: () => void;
  onLoad?: () => void;
  eager?: boolean;
}

export function Poster({
  posterPath,
  title,
  progress = 0,
  revealed = false,
  className = "",
  onError,
  onLoad,
  eager = false,
}: PosterProps) {
  const [loaded, setLoaded] = useState(false);
  const [failed, setFailed] = useState(false);
  const imgRef = useRef<HTMLImageElement>(null);
  const notifiedRef = useRef(false);

  const notifyLoad = useCallback(() => {
    if (notifiedRef.current) return;
    notifiedRef.current = true;
    setLoaded(true);
    onLoad?.();
  }, [onLoad]);

  // A cached image can finish loading before React attaches onLoad. Check
  // `complete` after mount so the skeleton never gets stuck on top of it.
  useEffect(() => {
    const image = imgRef.current;
    if (!image || !image.complete) return;
    if (image.naturalWidth > 0) {
      notifyLoad();
    } else {
      setFailed(true);
      onError?.();
    }
  }, [notifyLoad, onError]);

  const p = Math.min(1, Math.max(0, progress));
  const blur = revealed ? 0 : 18 * (1 - p);
  const scale = revealed ? 1 : 1.12 - 0.12 * p;
  const saturation = revealed ? 1 : 0.65 + 0.35 * p;
  const brightness = revealed ? 1 : 0.86 + 0.14 * p;

  return (
    <div className={`relative h-full w-full overflow-hidden bg-screen ${className}`}>
      {!failed && (
        <div
          className={`pointer-events-none absolute inset-0 bg-subtle transition-opacity duration-300 ${
            loaded ? "opacity-0" : "animate-pulse"
          }`}
        />
      )}

      {failed ? (
        <div className="flex h-full w-full flex-col items-center justify-center gap-2 bg-subtle text-muted">
          <FilmIcon className="h-8 w-8" />
          <span className="px-6 text-center text-xs font-medium">Poster unavailable</span>
        </div>
      ) : (
        <img
          ref={imgRef}
          src={posterUrl(posterPath, "w500")}
          alt={revealed ? `${title} poster` : "A blurred movie poster"}
          draggable={false}
          loading={eager ? "eager" : "lazy"}
          decoding="async"
          onLoad={() => {
            setLoaded(true);
            onLoad?.();
          }}
          onError={() => {
            setFailed(true);
            onError?.();
          }}
          className="h-full w-full select-none object-cover will-change-[filter,transform]"
          style={{
            filter: `blur(${blur.toFixed(2)}px) saturate(${saturation.toFixed(2)}) brightness(${brightness.toFixed(2)})`,
            transform: `scale(${scale.toFixed(3)})`,
            // A new poster should just be there, already blurred — animating
            // the filter on mount made the blur visibly "pulse". Only the
            // reveal sharpens, and it does so instantly while playing.
            transition: revealed
              ? "filter 420ms ease-out, transform 420ms ease-out"
              : "none",
          }}
        />
      )}
    </div>
  );
}
