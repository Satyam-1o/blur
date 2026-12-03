"use client";

import { useCallback, useState, useSyncExternalStore } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Brand } from "@/components/Brand";
import { ThemeToggle } from "@/components/ThemeToggle";
import { Lobby } from "@/components/live/Lobby";
import { LiveBoard } from "@/components/live/LiveBoard";
import { LiveResults } from "@/components/live/LiveResults";
import { JoinPanel } from "@/components/live/JoinPanel";
import { useLiveRoom, useRemaining } from "@/lib/useLiveRoom";
import {
  getIdentity,
  getServerIdentity,
  saveIdentity,
  subscribeIdentity,
} from "@/lib/live/identity";

export default function LiveRoom() {
  const params = useSearchParams();
  const roomId = (params.get("r") ?? "").trim().toUpperCase();

  const getSnapshot = useCallback(() => getIdentity(roomId), [roomId]);
  const identity = useSyncExternalStore(subscribeIdentity, getSnapshot, getServerIdentity);

  const { state, status, act, serverNow } = useLiveRoom(roomId, identity?.token ?? null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const run = useCallback(
    async (action: Record<string, unknown>) => {
      setBusy(true);
      const result = await act(action);
      setBusy(false);
      setError(result.ok ? "" : result.error ?? "Something went wrong.");
      return result;
    },
    [act],
  );

  const join = useCallback(
    async (name: string) => {
      setBusy(true);
      setError("");
      try {
        const response = await fetch(`/api/rooms/${encodeURIComponent(roomId)}`, {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({ action: "join", name }),
        });
        const data = (await response.json()) as {
          ok: boolean;
          token?: string;
          pid?: string;
          error?: string;
        };
        if (data.ok && data.token && data.pid) {
          saveIdentity(roomId, { token: data.token, pid: data.pid });
        } else {
          setError(data.error ?? "Could not join this match.");
        }
      } catch {
        setError("Could not reach the projector.");
      } finally {
        setBusy(false);
      }
    },
    [roomId],
  );

  const remaining = useRemaining(
    state?.phase === "round" ? state.roundEndsAt : null,
    serverNow,
    state?.phase === "round",
  );

  const revealRemaining = useRemaining(
    state?.phase === "reveal" ? state.revealEndsAt : null,
    serverNow,
    state?.phase === "reveal",
  );

  // Fire-and-forget so a quit frees the other players instead of leaving a
  // ghost that every round has to wait out.
  const sendLeave = useCallback(() => {
    if (!identity || typeof navigator === "undefined" || !navigator.sendBeacon) return;
    try {
      const body = new Blob([JSON.stringify({ token: identity.token, action: "leave" })], {
        type: "application/json",
      });
      navigator.sendBeacon(`/api/rooms/${encodeURIComponent(roomId)}`, body);
    } catch {
      /* best effort */
    }
  }, [identity, roomId]);

  if (!roomId) {
    return (
      <Centered>
        <Notice
          eyebrow="Live match"
          title="No room code."
          body="Open the invite link you were sent, or start a live match from the box office."
        />
      </Centered>
    );
  }

  if (!identity) {
    return (
      <Centered>
        <JoinPanel roomId={roomId} busy={busy} error={error} onJoin={join} />
      </Centered>
    );
  }

  if (status === "closed") {
    return (
      <Centered>
        <Notice
          eyebrow="Live match"
          title="This match is closed."
          body="The room has ended or the server was restarted. Start a fresh live match and send the new link."
        />
      </Centered>
    );
  }

  if (!state) {
    return (
      <Centered>
        <div className="border-2 border-edge bg-paper-2 px-5 py-4 font-mono text-[10px] font-bold uppercase tracking-[0.14em] shadow-print-sm">
          Connecting to room {roomId}…
        </div>
      </Centered>
    );
  }

  if (state.phase === "lobby") {
    return (
      <Centered>
        <Lobby
          state={state}
          myPid={identity.pid}
          busy={busy}
          error={error}
          onReady={(ready) => void run({ action: "ready", ready })}
          onStart={() => void run({ action: "start" })}
        />
      </Centered>
    );
  }

  if (state.phase === "done") {
    return (
      <LiveResults
        state={state}
        myPid={identity.pid}
        busy={busy}
        error={error}
        onRematch={() => void run({ action: "rematch" })}
        onExit={sendLeave}
      />
    );
  }

  return (
    <LiveBoard
      state={state}
      myPid={identity.pid}
      remaining={remaining}
      revealRemaining={revealRemaining}
      busy={busy}
      error={error}
      onExit={sendLeave}
      onGuess={async (guess) => {
        const result = await run({ action: "guess", roundIndex: state.roundIndex, guess });
        return result.correct === true;
      }}
      onPick={(movie) => {
        void run({ action: "pick", roundIndex: state.roundIndex, selectedId: movie.id });
      }}
      onSkip={() => {
        void run({ action: "skip", roundIndex: state.roundIndex });
      }}
    />
  );
}

function Centered({ children }: { children: React.ReactNode }) {
  return (
    <div className="relative flex min-h-dvh flex-col">
      <div className="paper-grain" aria-hidden />
      <header className="mx-auto flex w-full max-w-6xl items-center justify-between px-5 py-5">
        <Brand />
        <ThemeToggle />
      </header>
      <main className="mx-auto flex w-full max-w-6xl flex-1 items-center justify-center px-5 pb-16">
        {children}
      </main>
    </div>
  );
}

function Notice({ eyebrow, title, body }: { eyebrow: string; title: string; body: string }) {
  return (
    <div className="w-full max-w-md border-2 border-edge bg-paper-2 p-6 text-center shadow-print">
      <div className="font-mono text-[10px] font-bold uppercase tracking-[0.16em] text-flame">
        {eyebrow}
      </div>
      <h1 className="mt-2 font-display text-3xl uppercase leading-none">{title}</h1>
      <p className="mt-3 text-sm leading-relaxed text-ink-soft">{body}</p>
      <div className="mt-5 flex flex-col gap-2 sm:flex-row">
        <Link
          href="/"
          className="btn-press flex flex-1 items-center justify-center border-2 border-edge bg-butter px-4 py-2.5 font-mono text-[10px] font-bold uppercase tracking-[0.1em] shadow-print-sm"
        >
          Box office
        </Link>
        <button
          type="button"
          onClick={() => window.location.reload()}
          className="btn-press flex flex-1 items-center justify-center border-2 border-edge bg-paper px-4 py-2.5 font-mono text-[10px] font-bold uppercase tracking-[0.1em] shadow-print-sm hover:bg-paper-2"
        >
          Try again
        </button>
      </div>
    </div>
  );
}