"use client";

import type { LiveState } from "@/lib/live/types";
import { useShareUrl } from "@/lib/useShareUrl";
import { CopyField } from "@/components/ui/CopyField";
import { CheckIcon, LinkIcon, PlayIcon, UsersIcon } from "@/components/ui/Icons";
import { Scoreboard } from "@/components/live/Scoreboard";

interface LobbyProps {
  state: LiveState;
  myPid: string;
  busy: boolean;
  error: string;
  onReady: (ready: boolean) => void;
  onStart: () => void;
}

export function Lobby({ state, myPid, busy, error, onReady, onStart }: LobbyProps) {
  const shareUrl = useShareUrl();
  const me = state.players.find((player) => player.pid === myPid);
  const isHost = state.hostPid === myPid;
  const enough = state.players.length >= 2;
  const others = state.players.filter((player) => player.pid !== myPid);
  const waitingOn = others.filter((player) => !player.ready);

  return (
    <div className="mx-auto w-full max-w-2xl">
      <div className="border-2 border-edge bg-paper-2 shadow-print">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b-2 border-edge bg-ink px-4 py-2.5 font-mono text-[10px] font-bold uppercase tracking-[0.16em] text-paper">
          <span className="inline-flex items-center gap-2">
            <UsersIcon className="h-4 w-4" />
            Live match · lobby
          </span>
          <span>
            {state.mode === "typing" ? "Typed" : "4 choices"} · {state.rounds} reels
          </span>
        </div>

        <div className="p-5 sm:p-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <div className="font-mono text-[9px] font-bold uppercase tracking-[0.16em] text-ink-soft">
                Room code
              </div>
              <div className="font-display text-[clamp(2.6rem,10vw,4rem)] uppercase leading-none tracking-[0.06em]">
                {state.id}
              </div>
            </div>
            <span className="max-w-[13rem] rotate-[-2deg] border-2 border-edge bg-butter px-2.5 py-1.5 font-mono text-[9px] font-bold uppercase leading-relaxed tracking-[0.08em] shadow-print-sm">
              Everyone plays the same poster at the same time
            </span>
          </div>

          <CopyField
            className="mt-4"
            value={shareUrl || `?r=${state.id}`}
            label="Invite link"
            buttonLabel="Copy"
            hint="Send this to a friend. They join this room and the reel starts when you do."
          />

          <div className="mt-5">
            <div className="mb-2 flex items-center justify-between font-mono text-[9px] font-bold uppercase tracking-[0.14em] text-ink-soft">
              <span>Players ({state.players.length})</span>
              <span>{state.players.filter((player) => player.connected).length} online</span>
            </div>
            <Scoreboard players={state.players} myPid={myPid} phase="lobby" compact />
          </div>

          <div className="mt-5 flex flex-col gap-2.5 border-t-2 border-dashed border-edge/30 pt-4 sm:flex-row">
            <button
              type="button"
              onClick={() => onReady(!me?.ready)}
              disabled={busy}
              aria-pressed={me?.ready ?? false}
              className={`btn-press flex flex-1 items-center justify-center gap-2 border-2 border-edge px-5 py-3 font-display text-lg uppercase tracking-[0.04em] shadow-print-sm disabled:opacity-50 ${
                me?.ready ? "bg-good text-paper" : "bg-paper text-ink hover:bg-butter"
              }`}
            >
              <CheckIcon className="h-4 w-4" />
              {me?.ready ? "Ready" : "I'm ready"}
            </button>

            {isHost ? (
              <button
                type="button"
                onClick={onStart}
                disabled={busy || !enough}
                className="btn-press flex flex-1 items-center justify-center gap-2 border-2 border-edge bg-flame px-5 py-3 font-display text-lg uppercase tracking-[0.04em] text-paper shadow-print-sm disabled:cursor-not-allowed disabled:opacity-40"
              >
                <PlayIcon className="h-4 w-4" />
                Start the reel
              </button>
            ) : (
              <div className="flex flex-1 items-center justify-center border-2 border-dashed border-edge/40 px-4 py-3 text-center font-mono text-[10px] font-bold uppercase tracking-[0.1em] text-ink-soft">
                {waitingOn.length > 0
                  ? "Waiting for the host to start"
                  : "Waiting for the host to start"}
              </div>
            )}
          </div>

          {isHost && !enough && (
            <p className="mt-2 text-center font-mono text-[10px] uppercase tracking-[0.1em] text-ink-soft">
              Share the link — you need at least two players.
            </p>
          )}
          {isHost && enough && waitingOn.length > 0 && (
            <p className="mt-2 text-center font-mono text-[10px] uppercase tracking-[0.1em] text-ink-soft">
              Waiting on {waitingOn.map((player) => player.name).join(", ")} to ready up.
            </p>
          )}
          {error && (
            <p className="mt-2 text-center text-xs font-semibold text-bad" role="alert">
              {error}
            </p>
          )}
        </div>
      </div>

      <div className="mt-4 flex items-center justify-center gap-2 font-mono text-[9px] uppercase tracking-[0.1em] text-ink-soft">
        <LinkIcon className="h-3.5 w-3.5" />
        Everyone needs the link; the room lives while this tab stays open.
      </div>
    </div>
  );
}