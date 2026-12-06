"use client";

import { Suspense } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Game from "@/components/game/Game";

// With Cache Components, Next.js preserves a page's client state across
// navigations using React's <Activity>. That is great for forms and drafts,
// but a reel must always start clean: without a key, starting a new reel after
// returning home would restore the previous round's results. Keying the game on
// the URL (and the router's bfcacheId) remounts it for every fresh reel while
// still restoring it on browser back/forward.
function KeyedGame() {
  const params = useSearchParams();
  const { bfcacheId } = useRouter();

  return <Game key={`${bfcacheId}|${params.toString()}`} />;
}

export default function PlayPage() {
  return (
    <Suspense
      fallback={
        <div className="grid min-h-dvh place-items-center px-5">
          <div className="card px-4 py-3 text-sm text-muted">Loading…</div>
        </div>
      }
    >
      <KeyedGame />
    </Suspense>
  );
}
