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
      <div className="card anim-rise p-6">
        <div className="flex items-center gap-2 text-sm font-semibold">
          <UsersIcon className="h-4 w-4 text-accent" />
          Join live match
        </div>
        <p className="mt-1 text-xs text-muted">Room {roomId}</p>

        <form
          className="mt-6"
          onSubmit={(event) => {
            event.preventDefault();
            if (!busy) onJoin(name);
          }}
        >
          <label htmlFor="live-name" className="block">
            <span className="label">Playing as</span>
            <input
              id="live-name"
              value={name}
              onChange={(event) => setName(event.target.value)}
              maxLength={24}
              autoFocus
              placeholder="Your name"
              autoComplete="nickname"
              className="input mt-2"
            />
          </label>

          <p className="mt-4 text-sm leading-relaxed text-muted">
            You are joining room <span className="font-medium text-fg">{roomId}</span>. A live
            match plays the same poster for everyone at the same time.
          </p>

          {error && (
            <p className="mt-3 rounded-lg border border-danger/20 bg-danger-soft px-3 py-2 text-sm text-danger" role="alert">
              {error}
            </p>
          )}

          <button type="submit" disabled={busy} className="btn-primary mt-5 w-full py-3">
            {busy ? "Joining…" : "Join the match"}
          </button>
        </form>
      </div>
    </div>
  );
}
