# Blur

A fast, simple movie trivia game. Each round shows a blurred movie poster that sharpens as the clock runs down. Pick the film from four options before time expires — the faster the answer, the more points you score.

## Features

- **Solo play** with 10, 15 or 20 posters in classic mode.
- **Three game modes** — a fixed Classic reel, a 60-second Blitz where each miss costs 4 seconds, and an Endless run where the shrinking clock ends you.
- **Live matches** — create a room, share the link, and everyone plays the same poster on the same shared clock. Answers lock in live, each round reveals together, and the scoreboard updates as you go. Live matches use classic rules.
- **Challenge links** that carry your exact poster reel and your score, so friends can play the same rounds later and get an automatic head-to-head.
- **Multiple choice** — pick the right film from four options.
- **Three skips** in classic mode; each skip breaks your streak.
- **A shrinking clock** — classic rounds drop from 22 seconds to 8, while endless keeps shrinking to a four-second floor.
- **Speed-based scoring** plus round multipliers and streak bonuses.
- **A daily 10** — a fresh, hand-curated reel of ten niche posters, the same set for everyone that day. Rotates automatically through `data/daily-movies.json`; override any date with `data/daily-overrides.json`.
- **Daily streak & best** — your daily scores are kept per day in the browser, with a streak shown on the front page.
- **Light and dark themes** with a system-preference-aware toggle.
- Local best score and a dedicated game history page (stored in your browser; no account needed).

## Run it

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

```bash
npm run build
npm start
```

## Stack

Next.js 16 (App Router), React 19, Tailwind CSS 4.

Solo games, daily sets and challenge links need no backend: the reel and results are encoded in the URL, and personal stats live in `localStorage`.

Live matches use a small in-memory room store behind Route Handlers, with Server-Sent Events pushing state to each player. That means live mode needs a **single long-running Node server** (local `next start`, a VPS, Docker, or an AWS box) — not a serverless/edge deployment, and not multiple instances behind a load balancer. Rooms are cleared when the process restarts, so no database is required.

For a step-by-step production setup on a single EC2 instance with Caddy, see [`deploy/README.md`](deploy/README.md).

The bundled movie pool in `data/movies.json` contains 250 films and TMDB poster paths. The daily challenge draws from its own niche pool in `data/daily-movies.json` (about 85 harder-to-name films, each reused roughly every week); to hand-pick a specific day's reel, add it under `overrides` in `data/daily-overrides.json` as `"YYYY-MM-DD": [tmdbId, ...]`. Poster artwork belongs to the respective studios. This product uses the TMDB API but is not endorsed or certified by TMDB.