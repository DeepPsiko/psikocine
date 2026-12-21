import React from "react";
import { redirect } from "next/navigation";
import type { Metadata } from "next";
import { prisma } from "@/lib/prisma";
import { getSessionUser } from "@/lib/auth";
import { MOVIE_BASE_SELECT, mapMovieBase, ratingSummary } from "@/lib/movie-select";
import WatchlistClient from "./WatchlistClient";
import { MovieItem } from "@/types";

export const metadata: Metadata = {
  title: "Mi Watchlist — Psikos Cine",
  description: "Tu lista personalizada de películas pendientes y vistas en Psikos.",
};

export const revalidate = 0;

export default async function WatchlistPage() {
  const user = await getSessionUser();
  if (!user) {
    redirect("/login?next=/watchlist");
  }

  const [entries, ratingStats] = await Promise.all([
    prisma.watchlist.findMany({
      where: { userId: user.id },
      orderBy: { createdAt: "desc" },
      select: {
        isWatched: true,
        createdAt: true,
        movie: { select: MOVIE_BASE_SELECT },
      },
    }),
    prisma.rating.groupBy({
      by: ["movieId"],
      _count: { _all: true },
      _sum: { value: true },
    }),
  ]);

  const ratingStatsByMovie = new Map(ratingStats.map((s) => [s.movieId, s]));

  const formattedMovies: (MovieItem & { isWatched: boolean; addedAt: string })[] = entries.map(
    (entry) => {
      const m = entry.movie;

      return {
        ...mapMovieBase(m),
        ...ratingSummary(ratingStatsByMovie.get(m.id)),
        isWatched: entry.isWatched,
        addedAt: entry.createdAt.toISOString(),
      };
    }
  );

  return <WatchlistClient initialMovies={formattedMovies} />;
}
