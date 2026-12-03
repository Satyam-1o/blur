import { Suspense } from "react";
import LiveRoom from "@/components/live/LiveRoom";

export default function LivePage() {
  return (
    <Suspense
      fallback={
        <div className="grid min-h-dvh place-items-center bg-paper px-5">
          <div className="border-2 border-edge bg-paper-2 px-4 py-3 font-mono text-[10px] font-bold uppercase tracking-[0.14em] shadow-print-sm">
            Opening the live room...
          </div>
        </div>
      }
    >
      <LiveRoom />
    </Suspense>
  );
}