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
      <div className="card anim-rise p-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <div className="label">Room code</div>
            <div className="mt-1 text-4xl font-semibold tracking-[0.18em] tabular-nums">
              {state.id}
            </div>
          </div>
          <span className="badge">{state.rounds} reels · 4 choices</span>
        </div>

        <CopyField
          className="mt-6"
          value={shareUrl || `?r=${state.id}`}
          label="Invite link"
          buttonLabel="Copy"
          hint="Send this to a friend. They join this room and the reel starts when you do."
        />

        <div className="mt-6">
          <div className="mb-2 flex items-center justify-between text-xs text-muted">
            <span className="inline-flex items-center gap-1.5">
              <UsersIcon className="h-3.5 w-3.5" />
              Players ({state.players.length})
            </span>
            <span>{state.players.filter((player) => player.connected).length} online</span>
          </div>
          <Scoreboard players={state.players} myPid={myPid} phase="lobby" compact />
        </div>

        <div className="mt-6 flex flex-col gap-2.5 border-t border-line pt-5 sm:flex-row">
          <button
            type="button"
            onClick={() => onReady(!me?.ready)}
            disabled={busy}
            aria-pressed={me?.ready ?? false}
            className={`flex flex-1 items-center justify-center gap-2 rounded-xl px-4 py-3 text-sm font-semibold transition-colors disabled:cursor-not-allowed disabled:opacity-50 ${
              me?.ready
                ? "bg-success text-on-success hover:bg-success/90"
                : "border border-line bg-surface text-fg hover:bg-subtle"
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
              className="btn-primary flex-1 py-3"
            >
              <PlayIcon className="h-4 w-4" />
              Start the reel
            </button>
          ) : (
            <div className="flex flex-1 items-center justify-center rounded-xl border border-dashed border-line px-4 py-3 text-center text-xs text-muted">
              Waiting for the host to start
            </div>
          )}
        </div>

        {isHost && !enough && (
          <p className="mt-3 text-center text-xs text-muted">
            Share the link — you need at least two players.
          </p>
        )}
        {isHost && enough && waitingOn.length > 0 && (
          <p className="mt-3 text-center text-xs text-muted">
            Waiting on {waitingOn.map((player) => player.name).join(", ")} to ready up.
          </p>
        )}
        {error && (
          <p className="mt-3 text-center text-sm text-danger" role="alert">
            {error}
          </p>
        )}
      </div>

      <div className="mt-4 flex items-center justify-center gap-2 text-xs text-muted">
        <LinkIcon className="h-3.5 w-3.5" />
        Everyone needs the link; the room lives while this tab stays open.
      </div>
    </div>
  );
}
