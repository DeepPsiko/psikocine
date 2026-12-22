import { unstable_cache } from "next/cache";
import { prisma } from "@/lib/prisma";
import { ratingSummary } from "@/lib/movie-select";
import type { MovieCardData } from "@/components/MovieCard";

export interface HomeCatalogue {
  popular: MovieCardData[];
  topRated: MovieCardData[];
  recent: MovieCardData[];
}

async function buildHomeCatalogue(): Promise<HomeCatalogue> {
  // Only ids are needed to rank; full card fields are loaded for the movies
  // that actually appear on the home page.
  const [movieOrder, ratingStats] = await Promise.all([
    prisma.movie.findMany({
      orderBy: { createdAt: "desc" },
      select: { id: true },
    }),
    prisma.rating.groupBy({
      by: ["movieId"],
      _count: { _all: true },
      _sum: { value: true },
    }),
  ]);

  const ratingStatsByMovie = new Map(
    ratingStats.map((stat) => [stat.movieId, stat])
  );
  const ranked = movieOrder.map((movie) => {
    const { averageRating, ratingCount } = ratingSummary(
      ratingStatsByMovie.get(movie.id)
    );
    return { id: movie.id, averageRating, ratingCount };
  });

  const popularIds = [...ranked]
    .sort(
      (a, b) =>
        b.ratingCount - a.ratingCount ||
        b.averageRating - a.averageRating
    )
    .slice(0, 6)
    .map((movie) => movie.id);

  const topRatedIds = [...ranked]
    .filter((movie) => movie.ratingCount > 0)
    .sort(
      (a, b) =>
        b.averageRating - a.averageRating ||
        b.ratingCount - a.ratingCount
    )
    .slice(0, 6)
    .map((movie) => movie.id);

  const recentIds = ranked.slice(0, 6).map((movie) => movie.id);
  const selectedIds = Array.from(
    new Set([...popularIds, ...topRatedIds, ...recentIds])
  );

  const moviesRaw = selectedIds.length
    ? await prisma.movie.findMany({
        where: { id: { in: selectedIds } },
        select: {
          id: true,
          title: true,
          year: true,
          poster: true,
          duration: true,
          genres: {
            select: {
              genre: { select: { id: true, name: true, slug: true } },
            },
          },
        },
      })
    : [];

  const movieById = new Map(moviesRaw.map((movie) => [movie.id, movie]));
  const statsById = new Map(ranked.map((movie) => [movie.id, movie]));

  const toCard = (id: string): MovieCardData | null => {
    const movie = movieById.get(id);
    const stats = statsById.get(id);
    if (!movie || !stats) return null;

    return {
      id: movie.id,
      title: movie.title,
      year: movie.year,
      poster: movie.poster.startsWith("data:")
        ? `/api/movies/${movie.id}/poster`
        : movie.poster,
      duration: movie.duration,
      genres: movie.genres.map((g) => ({
        id: g.genre.id,
        name: g.genre.name,
        slug: g.genre.slug,
      })),
      averageRating: stats.averageRating,
      ratingCount: stats.ratingCount,
    };
  };

  const toCards = (ids: string[]) =>
    ids
      .map(toCard)
      .filter((movie): movie is MovieCardData => movie !== null);

  return {
    popular: toCards(popularIds),
    topRated: toCards(topRatedIds),
    recent: toCards(recentIds),
  };
}

export const getHomeCatalogue = unstable_cache(
  buildHomeCatalogue,
  ["home-catalogue"],
  {
    revalidate: 60,
    tags: ["movie-catalog"],
  }
);
