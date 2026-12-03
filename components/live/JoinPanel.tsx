"use client";

import { useState } from "react";
import { UsersIcon } from "@/components/ui/Icons";

interface JoinPanelProps {
  roomId: string;
  busy: boolean;
  error: string;
  onJoin: (name: string) => void;
}

export function JoinPanel({ roomId, busy, error, onJoin }: JoinPanelProps) {
  const [name, setName] = useState("");

  return (
    <div className="mx-auto w-full max-w-md">
      <div className="border-2 border-edge bg-paper-2 shadow-print">
        <div className="flex items-center justify-between border-b-2 border-edge bg-ink px-4 py-2 font-mono text-[9px] font-bold uppercase tracking-[0.16em] text-paper">
          <span className="inline-flex items-center gap-1.5">
            <UsersIcon className="h-3.5 w-3.5" />
            Join live match
          </span>
          <span>Room {roomId}</span>
        </div>
        <form
          className="p-5 sm:p-6"
          onSubmit={(event) => {
            event.preventDefault();
            if (!busy) onJoin(name);
          }}
        >
          <label htmlFor="live-name" className="block">
            <span className="font-mono text-[10px] font-bold uppercase tracking-[0.16em] text-ink-soft">
              Playing as
            </span>
            <input
              id="live-name"
              value={name}
              onChange={(event) => setName(event.target.value)}
              maxLength={24}
              autoFocus
              placeholder="YOUR NAME"
              autoComplete="nickname"
              className="mt-1 w-full border-b-2 border-edge bg-transparent pb-1 font-display text-2xl uppercase tracking-wide text-ink placeholder:text-ink/25 focus:border-flame focus:outline-none"
            />
          </label>

          <p className="mt-4 text-sm leading-relaxed text-ink-soft">
            You are joining room <span className="font-mono font-bold text-ink">{roomId}</span>. A
            live match plays the same poster for everyone at the same time.
          </p>

          {error && (
            <p className="mt-3 border-2 border-bad bg-bad/10 px-3 py-2 text-xs font-semibold text-bad" role="alert">
              {error}
            </p>
          )}

          <button
            type="submit"
            disabled={busy}
            className="btn-press mt-5 flex w-full items-center justify-center gap-2 border-2 border-edge bg-flame px-5 py-3.5 font-display text-xl uppercase tracking-[0.04em] text-paper shadow-print disabled:opacity-50"
          >
            {busy ? "Opening the door…" : "Join the match"}
          </button>
        </form>
      </div>
    </div>
  );
}