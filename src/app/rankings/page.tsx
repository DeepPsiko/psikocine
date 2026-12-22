import React from "react";
import type { Metadata } from "next";
import { prisma } from "@/lib/prisma";
import { ratingSummary } from "@/lib/movie-select";
import RankingsExplorer, { RankingGroup } from "./RankingsExplorer";

export const metadata: Metadata = {
  title: "Rankings — Psikos Cine",
  description:
    "Las mejores películas calificadas, más votadas, comentadas y favoritas por la comunidad cinéfila de Psikos.",
};

export const revalidate = 60;

export default async function RankingsPage() {
  const [rawMovies, ratingStats] = await Promise.all([
    prisma.movie.findMany({
      select: {
        id: true,
        title: true,
        poster: true,
        year: true,
        director: true,
        genres: {
          select: { genre: { select: { name: true } } },
        },
        _count: { select: { reviews: true, favorites: true } },
      },
    }),
    prisma.rating.groupBy({
      by: ["movieId"],
      _count: { _all: true },
      _sum: { value: true },
    }),
  ]);

  const ratingStatsByMovie = new Map(ratingStats.map((s) => [s.movieId, s]));

  const movies = rawMovies.map((m) => {
    const { averageRating, ratingCount } = ratingSummary(
      ratingStatsByMovie.get(m.id)
    );

    return {
      id: m.id,
      title: m.title,
      poster: m.poster.startsWith("data:")
        ? `/api/movies/${m.id}/poster`
        : m.poster,
      year: m.year,
      director: m.director,
      genres: m.genres.map((g) => g.genre.name),
      averageRating,
      ratingCount,
      reviewCount: m._count.reviews,
      favoritesTotal: m._count.favorites,
    };
  });

  const toEntry = (
    m: (typeof movies)[number],
    metric: string
  ) => ({
    id: m.id,
    title: m.title,
    poster: m.poster,
    year: m.year,
    director: m.director,
    genres: m.genres,
    averageRating: m.averageRating,
    ratingCount: m.ratingCount,
    metric,
  });

  // Top Rated (min 1 rating)
  const topRated = [...movies]
    .filter((m) => m.ratingCount > 0)
    .sort((a, b) => b.averageRating - a.averageRating || b.ratingCount - a.ratingCount)
    .slice(0, 10);

  // Most Voted
  const mostVoted = [...movies]
    .sort((a, b) => b.ratingCount - a.ratingCount || b.averageRating - a.averageRating)
    .slice(0, 5);

  // Most Reviewed
  const mostReviewed = [...movies]
    .sort((a, b) => (b.reviewCount || 0) - (a.reviewCount || 0))
    .slice(0, 5);

  // Community Favorites
  const favorites = [...movies]
    .sort((a, b) => b.favoritesTotal - a.favoritesTotal)
    .slice(0, 5);

  const rankings: RankingGroup[] = [
    {
      key: "top",
      label: "Mejor calificadas",
      heading: "Mejor calificadas por Psikos",
      description: "El podio del cine votado por nuestra comunidad.",
      entries: topRated.map((m) =>
        toEntry(m, `${m.ratingCount} ${m.ratingCount === 1 ? "voto" : "votos"}`)
      ),
    },
    {
      key: "voted",
      label: "Más votadas",
      heading: "Más votadas por Psikos",
      description: "Las películas que más votos han recibido del grupo.",
      entries: mostVoted.map((m) =>
        toEntry(m, `${m.ratingCount} ${m.ratingCount === 1 ? "voto" : "votos"}`)
      ),
    },
    {
      key: "reviewed",
      label: "Más comentadas",
      heading: "Más comentadas por Psikos",
      description: "Las películas que más opiniones han generado.",
      entries: mostReviewed.map((m) =>
        toEntry(
          m,
          `${m.reviewCount ?? 0} ${
            (m.reviewCount ?? 0) === 1 ? "opinión" : "opiniones"
          }`
        )
      ),
    },
    {
      key: "favorites",
      label: "Favoritas del grupo",
      heading: "Favoritas del grupo",
      description: "Las películas que más veces se han guardado como favoritas.",
      entries: favorites.map((m) =>
        toEntry(
          m,
          `${m.favoritesTotal} ${
            m.favoritesTotal === 1 ? "favorita" : "favoritas"
          }`
        )
      ),
    },
  ];

  return (
    <div className="mx-auto max-w-7xl space-y-10 px-4 py-8 sm:px-6 lg:px-8">
      {/* Header */}
      <header className="border-b border-white/[0.07] pb-6">
        <h1 className="text-3xl font-black tracking-[-0.025em] text-white sm:text-4xl">
          Rankings de Psikos
        </h1>
        <p className="mt-2 max-w-xl text-sm leading-relaxed text-slate-400">
          Las películas consagradas por el grupo según calificación, popularidad
          y debates.
        </p>
      </header>

      <RankingsExplorer rankings={rankings} />
    </div>
  );
}
