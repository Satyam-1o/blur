# Blind Reel

A fast, simple movie trivia game. Each round shows a blurred movie poster that sharpens as the clock runs down. Name the film before time expires — the faster the answer, the more points you score.

## Features

- **Solo play** with 5, 10 or 15 rounds.
- **Typing or multiple choice** — typing pays more points.
- **Three skips** for the whole game; each skip breaks your streak.
- **A shrinking clock** — every round is shorter than the last (22 seconds down to 8).
- **Speed-based scoring** plus round multipliers and streak bonuses.
- **Challenge links** that carry your exact poster reel and your score, so friends play the same rounds and get an automatic head-to-head.
- **A daily 10** — the same poster set for everyone that day.
- Local best score and recent games (no account needed).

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

Next.js 16 (App Router), React 19, Tailwind CSS 4. No backend or database: game state and challenge payloads live in the URL, personal stats live in `localStorage`.

The bundled movie pool in `data/movies.json` contains 250 films and TMDB poster paths. Poster artwork belongs to the respective studios. This product uses the TMDB API but is not endorsed or certified by TMDB.