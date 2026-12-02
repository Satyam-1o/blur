"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { LiveState } from "./live/types";

export type LiveStatus = "idle" | "connecting" | "live" | "closed";

export interface LiveActionResponse {
  ok: boolean;
  error?: string;
  state?: LiveState;
  correct?: boolean;
}

/**
 * Connects to a match over SSE and exposes the latest `LiveState` plus an
 * `act` helper for mutations. State is never mutated locally: every change is
 * echoed back from the server, so the clock and scoring stay authoritative.
 *
 * Care is taken never to call setState synchronously inside the effect body
 * (a lint error in this project); every update happens in a promise or event
 * callback.
 */
export function useLiveRoom(roomId: string, token: string | null) {
  const [state, setState] = useState<LiveState | null>(null);
  const [error, setError] = useState(false);
  const offsetRef = useRef(0);
  const lastRef = useRef<{ id: string; rev: number } | null>(null);

  const apply = useCallback((next: LiveState) => {
    // A slow POST response must never replace a newer frame already pushed by
    // SSE (which would briefly roll the score or phase back). Ignore anything
    // older than what this client already holds for the same room.
    const last = lastRef.current;
    if (last && last.id === next.id && next.rev < last.rev) return;
    lastRef.current = { id: next.id, rev: next.rev };
    offsetRef.current = next.now - Date.now();
    setState(next);
    setError(false);
  }, []);

  useEffect(() => {
    if (!roomId || !token) return;

    let cancelled = false;
    let source: EventSource | null = null;

    fetch(`/api/rooms/${encodeURIComponent(roomId)}?t=${encodeURIComponent(token)}`, {
      cache: "no-store",
    })
      .then(async (response) => {
        if (cancelled) return;
        if (!response.ok) {
          setError(true);
          return;
        }
        const data = (await response.json()) as { ok: boolean; state?: LiveState };
        if (cancelled) return;
        if (!data.ok || !data.state) {
          setError(true);
          return;
        }
        apply(data.state);

        const es = new EventSource(
          `/api/rooms/${encodeURIComponent(roomId)}/stream?t=${encodeURIComponent(token)}`,
        );
        source = es;
        es.addEventListener("state", (event) => {
          if (cancelled) return;
          try {
            apply(JSON.parse((event as MessageEvent).data) as LiveState);
          } catch {
            /* ignore a malformed frame */
          }
        });
      })
      .catch(() => {
        if (!cancelled) setError(true);
      });

    return () => {
      cancelled = true;
      source?.close();
    };
  }, [roomId, token, apply]);

  const act = useCallback(
    async (action: Record<string, unknown>): Promise<LiveActionResponse> => {
      if (!token) return { ok: false, error: "You are not signed in to this match." };
      try {
        const response = await fetch(`/api/rooms/${encodeURIComponent(roomId)}`, {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({ token, ...action }),
        });
        const data = (await response.json()) as LiveActionResponse;
        if (data.state) apply(data.state);
        return data;
      } catch {
        return { ok: false, error: "Could not reach the projector." };
      }
    },
    [roomId, token, apply],
  );

  const serverNow = useCallback(() => Date.now() + offsetRef.current, []);

  const status: LiveStatus = !token ? "idle" : error ? "closed" : state ? "live" : "connecting";

  return { state, status, act, serverNow };
}

/** A smooth ms countdown driven by the server-aligned clock. */
export function useRemaining(
  endsAt: number | null,
  serverNow: () => number,
  active: boolean,
): number {
  const [remaining, setRemaining] = useState(0);

  useEffect(() => {
    if (!active || endsAt === null) return;
    let raf = 0;
    const tick = () => {
      const next = Math.max(0, endsAt - serverNow());
      setRemaining(next);
      if (next > 0) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [endsAt, active, serverNow]);

  return active && endsAt !== null ? remaining : 0;
}
