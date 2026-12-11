import rawMovies from "@/data/movies.json";
import rawDailyMovies from "@/data/daily-movies.json";
import type { Movie } from "./types";

export const MOVIES: Movie[] = rawMovies as Movie[];

export const DAILY_MOVIES: Movie[] = rawDailyMovies as Movie[];

/** Every film the app knows: the classic pool plus the niche daily pool. */
export const ALL_MOVIES: Movie[] = [
  ...MOVIES,
  ...DAILY_MOVIES.filter((movie) => !MOVIES.some((existing) => existing.id === movie.id)),
];

/** Resolve any movie (classic pool or daily pool) by id. */
export const MOVIE_BY_ID: ReadonlyMap<number, Movie> = new Map(
  ALL_MOVIES.map((movie) => [movie.id, movie]),
);

export function posterUrl(posterPath: string, size: "w342" | "w500" | "w780" = "w500"): string {
  return `https://image.tmdb.org/t/p/${size}${posterPath}`;
}
