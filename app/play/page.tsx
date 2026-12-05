import { Suspense } from "react";
import Game from "@/components/game/Game";

export default function PlayPage() {
  return (
    <Suspense
      fallback={
        <div className="grid min-h-dvh place-items-center px-5">
          <div className="card px-4 py-3 text-sm text-muted">Loading…</div>
        </div>
      }
    >
      <Game />
    </Suspense>
  );
}
