import { Suspense } from "react";
import LiveRoom from "@/components/live/LiveRoom";

export default function LivePage() {
  return (
    <Suspense
      fallback={
        <div className="grid min-h-dvh place-items-center px-5">
          <div className="card px-4 py-3 text-sm text-muted">Loading…</div>
        </div>
      }
    >
      <LiveRoom />
    </Suspense>
  );
}
