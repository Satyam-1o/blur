"use client";

import type { LivePhase, LivePlayer } from "@/lib/live/types";
import { CheckIcon, FlameIcon, SkipIcon, TrophyIcon } from "@/components/ui/Icons";

interface ScoreboardProps {
  players: LivePlayer[];
  myPid: string;
  phase: LivePhase;
  compact?: boolean;
}

export function Scoreboard({ players, myPid, phase, compact = false }: ScoreboardProps) {
  const ranked = [...players].sort((a, b) => b.score - a.score);

  return (
    <div className={`grid gap-2 ${players.length > 2 ? "sm:grid-cols-2" : ""}`}>
      {ranked.map((player, index) => {
        const mine = player.pid === myPid;
        const status =
          phase === "round"
            ? player.locked
              ? "Locked in"
              : player.connected
                ? "Thinking"
                : "Away"
            : phase === "reveal"
              ? player.connected
                ? "Revealed"
                : "Away"
              : phase === "done"
                ? "Final"
                : player.connected
                  ? "Ready"
                  : "Away";

        return (
          <div
            key={player.pid}
            className={`rounded-xl border px-3 py-2.5 ${
              mine ? "border-accent/30 bg-accent-soft" : "border-line bg-surface"
            }`}
          >
            <div className="flex items-center justify-between gap-3">
              <div className="flex min-w-0 items-center gap-2.5">
                <span
                  className={`grid h-6 w-6 shrink-0 place-items-center rounded-full text-xs font-semibold ${
                    index === 0 ? "bg-accent text-on-accent" : "bg-subtle text-muted"
                  }`}
                >
                  {index === 0 ? <TrophyIcon className="h-3.5 w-3.5" /> : index + 1}
                </span>
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5">
                    <span className="truncate text-sm font-semibold leading-tight">
                      {player.name}
                    </span>
                    {mine && (
                      <span className="text-[10px] font-medium text-accent">you</span>
                    )}
                  </div>
                  <div className="mt-0.5 flex items-center gap-1.5 text-[11px] text-muted">
                    <span
                      className={`h-1.5 w-1.5 rounded-full ${
                        player.connected ? "bg-success" : "bg-muted"
                      }`}
                      aria-hidden
                    />
                    {status}
                    {player.isHost && <span>· host</span>}
                  </div>
                </div>
              </div>

              <div className="text-right">
                <div className="text-sm font-semibold tabular-nums">
                  {player.score.toLocaleString()}
                </div>
                <div className="text-[10px] text-muted">pts</div>
              </div>
            </div>

            {!compact && (
              <div className="mt-2 flex items-center gap-3 border-t border-line pt-2 text-[10px] text-muted">
                <span className="inline-flex items-center gap-1">
                  <CheckIcon className="h-3 w-3" />
                  {player.correct} named
                </span>
                <span className="inline-flex items-center gap-1">
                  <FlameIcon className="h-3 w-3" />
                  {player.bestStreak} best
                </span>
                <span className="inline-flex items-center gap-1">
                  <SkipIcon className="h-3 w-3" />
                  {player.skipsLeft} left
                </span>
                {player.marks && (
                  <span className="ml-auto tracking-[0.12em]" aria-hidden>
                    {player.marks}
                  </span>
                )}
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}
