import React from "react";
import type { Metadata } from "next";
import { prisma } from "@/lib/prisma";
import { MovieItem } from "@/types";
import RankingsExplorer, { RankingGroup } from "./RankingsExplorer";

export const metadata: Metadata = {
  title: "Rankings — Psikos Cine",
  description:
    "Las mejores películas calificadas, más votadas, comentadas y favoritas por la comunidad cinéfila de Psikos.",
};

export const revalidate = 0;

export default async function RankingsPage() {
  const rawMovies = await prisma.movie.findMany({
    include: {
      genres: { include: { genre: true } },
      ratings: true,
      reviews: { select: { id: true } },
      favorites: { select: { id: true } },
    },
  });

  const movies: (MovieItem & { favoritesTotal: number })[] = rawMovies.map(
    (m) => {
      const ratingCount = m.ratings.length;
      const totalScore = m.ratings.reduce((acc, curr) => acc + curr.value, 0);
      const averageRating =
        ratingCount > 0 ? Number((totalScore / ratingCount).toFixed(1)) : 0;

      return {
        id: m.id,
        title: m.title,
        originalTitle: m.originalTitle,
        year: m.year,
        description: m.description,
        poster: m.poster,
        backdrop: m.backdrop,
        duration: m.duration,
        director: m.director,
        cast: m.cast,
        country: m.country,
        trailerUrl: m.trailerUrl,
        createdAt: m.createdAt.toISOString(),
        genres: m.genres.map((g) => ({
          id: g.genre.id,
          name: g.genre.name,
          slug: g.genre.slug,
        })),
        averageRating,
        ratingCount,
        reviewCount: m.reviews.length,
        favoritesTotal: m.favorites.length,
      };
    }
  );

  const toEntry = (
    m: MovieItem & { favoritesTotal: number },
    metric: string
  ) => ({
    id: m.id,
    title: m.title,
    poster: m.poster,
    year: m.year,
    director: m.director,
    genres: m.genres.map((g) => g.name),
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
