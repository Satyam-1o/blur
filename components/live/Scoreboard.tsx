"use client";

import type { LivePhase, LivePlayer } from "@/lib/live/types";
import { CheckIcon, FlameIcon, SkipIcon, TrophyIcon, UsersIcon } from "@/components/ui/Icons";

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
            className={`relative overflow-hidden border-2 border-edge px-3 py-2.5 shadow-print-sm ${
              mine ? "bg-butter" : "bg-paper"
            }`}
          >
            <div className="flex items-center justify-between gap-2">
              <div className="flex min-w-0 items-center gap-2">
                <span
                  className={`grid h-6 w-6 shrink-0 place-items-center border-2 border-edge font-mono text-[10px] font-bold ${
                    index === 0 ? "bg-flame text-paper" : "bg-paper-2 text-ink"
                  }`}
                >
                  {index === 0 ? <TrophyIcon className="h-3.5 w-3.5" /> : index + 1}
                </span>
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5">
                    <span className="truncate font-display text-lg uppercase leading-none tracking-[0.01em]">
                      {player.name}
                    </span>
                    {mine && <span className="font-mono text-[8px] uppercase text-flame">you</span>}
                  </div>
                  <div className="mt-0.5 flex items-center gap-1.5 font-mono text-[8px] uppercase tracking-[0.08em] text-ink-soft">
                    <span
                      className={`inline-block h-1.5 w-1.5 rounded-full ${
                        player.connected ? "bg-good" : "bg-ink/30"
                      }`}
                      aria-hidden
                    />
                    {status}
                    {player.isHost && <span className="text-flame">· host</span>}
                  </div>
                </div>
              </div>

              <div className="text-right">
                <div className="font-display text-2xl leading-none tabular-nums">
                  {player.score.toLocaleString()}
                </div>
                <div className="font-mono text-[8px] uppercase tracking-[0.1em] text-ink-soft">pts</div>
              </div>
            </div>

            {!compact && (
              <div className="mt-2 flex items-center gap-3 border-t-2 border-dashed border-edge/20 pt-1.5 font-mono text-[8px] uppercase tracking-[0.08em] text-ink-soft">
                <span className="inline-flex items-center gap-1">
                  <CheckIcon className="h-3 w-3" />
                  {player.correct} named
                </span>
                <span className="inline-flex items-center gap-1">
                  <FlameIcon className="h-3 w-3" />
                  ×{player.bestStreak} best
                </span>
                <span className="inline-flex items-center gap-1">
                  <SkipIcon className="h-3 w-3" />
                  {player.skipsLeft} left
                </span>
                {player.marks && (
                  <span className="ml-auto inline-flex items-center gap-1 text-ink/50" aria-hidden>
                    <UsersIcon className="h-3 w-3" />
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