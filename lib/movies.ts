import rawMovies from "@/data/movies.json";
import type { Movie } from "./types";

export const MOVIES: Movie[] = rawMovies as Movie[];

export const MOVIE_BY_ID: ReadonlyMap<number, Movie> = new Map(
  MOVIES.map((movie) => [movie.id, movie]),
);

export function posterUrl(posterPath: string, size: "w342" | "w500" | "w780" = "w500"): string {
  return `https://image.tmdb.org/t/p/${size}${posterPath}`;
}