"use client";

import Link from "next/link";
import { Brand } from "@/components/Brand";
import { ThemeToggle } from "@/components/ThemeToggle";
import { FilmIcon, PlayIcon } from "@/components/ui/Icons";
import { GAME_MODE_META } from "@/lib/game";
import { clearHistory, type HistoryEntry } from "@/lib/storage";
import { useStore } from "@/lib/useStore";

export function History() {
  const store = useStore();
  const games = store.history;

  const totals = games.reduce(
    (acc, entry) => {
      acc.score += entry.score;
      acc.correct += entry.correct;
      acc.rounds += entry.total || entry.rounds;
      return acc;
    },
    { score: 0, correct: 0, rounds: 0 },
  );

  const average = games.length ? Math.round(totals.score / games.length) : 0;
  const accuracy = totals.rounds
    ? Math.round((totals.correct / totals.rounds) * 100)
    : 0;

  function clear() {
    const ok = window.confirm(
      "Clear every game and your best score? This cannot be undone.",
    );
    if (ok) clearHistory();
  }

  return (
    <div className="flex min-h-dvh flex-col">
      <header className="mx-auto flex w-full max-w-5xl items-center justify-between gap-3 px-5 py-5">
        <Brand />
        <div className="flex items-center gap-2">
          <Link href="/" className="btn-secondary btn-sm">
            <PlayIcon className="h-3.5 w-3.5" />
            Play
          </Link>
          <Link
            href="/calendar"
            className="px-2 text-sm text-muted transition-colors hover:text-fg"
          >
            Calendar
          </Link>
          <ThemeToggle />
        </div>
      </header>

      <main className="mx-auto w-full max-w-3xl flex-1 px-5 pb-16">
        <p className="text-sm font-medium text-accent">Your record</p>
        <h1 className="mt-2 text-3xl font-semibold tracking-tight sm:text-4xl">
          Game history
        </h1>
        <p className="mt-2 max-w-lg text-sm leading-relaxed text-muted">
          Finished reels are kept on this device. No account, no upload.
        </p>

        <section className="mt-7 grid grid-cols-2 gap-2.5 sm:grid-cols-4">
          <Stat index={0} label="Games" value={games.length.toLocaleString()} />
          <Stat index={1} label="Best score" value={store.best.toLocaleString()} />
          <Stat index={2} label="Average" value={average.toLocaleString()} />
          <Stat index={3} label="Accuracy" value={`${accuracy}%`} />
        </section>

        {games.length === 0 ? (
          <section className="card anim-rise mt-6 p-10 text-center">
            <div className="mx-auto grid h-11 w-11 place-items-center rounded-full bg-subtle text-muted">
              <FilmIcon className="h-5 w-5" />
            </div>
            <h2 className="mt-4 text-lg font-semibold">No games yet</h2>
            <p className="mx-auto mt-1 max-w-xs text-sm leading-relaxed text-muted">
              Play a reel and your score will show up here.
            </p>
            <Link href="/" className="btn-primary mt-5">
              <PlayIcon className="h-4 w-4" />
              Play a reel
            </Link>
          </section>
        ) : (
          <section className="mt-8">
            <div className="flex items-center justify-between gap-3 border-b border-line pb-2">
              <h2 className="text-lg font-semibold tracking-tight">
                Recent games
              </h2>
              <button type="button" onClick={clear} className="btn-ghost btn-sm">
                Clear history
              </button>
            </div>

            <ul className="mt-3 space-y-2">
              {games.map((entry, index) => (
                <GameRow key={`${entry.date}-${index}`} entry={entry} index={index} />
              ))}
            </ul>

            <p className="mt-4 text-xs text-muted">
              Showing the last {games.length}{" "}
              {games.length === 1 ? "game" : "games"}.
            </p>
          </section>
        )}
      </main>

      <footer className="mx-auto w-full max-w-3xl px-5 pb-8 text-center text-xs leading-relaxed text-muted">
        <p>
          This product uses the TMDB API but is not endorsed or certified by
          TMDB.
        </p>
      </footer>
    </div>
  );
}

/** Older builds stored "choice"/"typing" modes; fall back to Classic. */
function modeLabel(mode: HistoryEntry["mode"]): string {
  return mode && mode in GAME_MODE_META
    ? GAME_MODE_META[mode].label
    : GAME_MODE_META.classic.label;
}

function GameRow({ entry, index }: { entry: HistoryEntry; index: number }) {
  const total = entry.total || entry.rounds;
  const pct = total ? Math.round((entry.correct / total) * 100) : 0;
  const date = new Date(entry.date);

  return (
    <li
      className="anim-rise card flex items-center gap-4 px-4 py-3"
      style={{ animationDelay: `${Math.min(index, 8) * 30}ms` }}
    >
      <div className="min-w-0 flex-1">
        <div className="text-sm font-medium">
          {date.toLocaleDateString(undefined, {
            month: "short",
            day: "numeric",
            year: "numeric",
          })}
        </div>
        <div className="mt-0.5 text-xs text-muted">
          {date.toLocaleTimeString(undefined, {
            hour: "2-digit",
            minute: "2-digit",
          })}
          {" · "}
          {modeLabel(entry.mode)}
          {" · "}
          {entry.correct}/{total} correct
        </div>
      </div>

      <div className="hidden w-24 sm:block" aria-hidden>
        <div className="h-1.5 overflow-hidden rounded-full bg-subtle">
          <div
            className="h-full rounded-full bg-accent"
            style={{ width: `${pct}%` }}
          />
        </div>
        <div className="mt-1 text-right text-[11px] text-muted">{pct}%</div>
      </div>

      <div className="w-20 shrink-0 text-right">
        <div className="text-sm font-semibold tabular-nums">
          {entry.score.toLocaleString()}
        </div>
        <div className="text-[11px] text-muted">points</div>
      </div>
    </li>
  );
}

function Stat({
  label,
  value,
  index,
}: {
  label: string;
  value: string;
  index: number;
}) {
  return (
    <div
      className="anim-rise card px-4 py-3"
      style={{ animationDelay: `${index * 60}ms` }}
    >
      <div className="text-[11px] font-medium text-muted">{label}</div>
      <div className="mt-1 text-xl font-semibold tabular-nums">{value}</div>
    </div>
  );
}
