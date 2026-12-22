import { Prisma } from "@prisma/client";

/**
 * Minimal scalar fields + genres needed to render a movie summary.
 * Avoids pulling heavy relations (ratings, reviews, favorites, watchlists).
 */
export const MOVIE_BASE_SELECT = {
  id: true,
  title: true,
  originalTitle: true,
  year: true,
  description: true,
  poster: true,
  backdrop: true,
  duration: true,
  director: true,
  cast: true,
  country: true,
  trailerUrl: true,
  createdAt: true,
  genres: {
    select: {
      genre: { select: { id: true, name: true, slug: true } },
    },
  },
} satisfies Prisma.MovieSelect;

export type MovieBase = Prisma.MovieGetPayload<{ select: typeof MOVIE_BASE_SELECT }>;

/**
 * Movie summary without the heavy poster/backdrop data URIs.
 * List endpoints serve images through /api/movies/[id]/poster instead.
 */
export const MOVIE_LIST_SELECT = {
  id: true,
  title: true,
  originalTitle: true,
  year: true,
  description: true,
  poster: true,
  duration: true,
  director: true,
  cast: true,
  country: true,
  trailerUrl: true,
  createdAt: true,
  genres: MOVIE_BASE_SELECT.genres,
} satisfies Prisma.MovieSelect;

export type MovieListBase = Prisma.MovieGetPayload<{ select: typeof MOVIE_LIST_SELECT }>;

export interface RatingGroupStats {
  _count: { _all: number };
  _sum: { value: number | null };
}

export function ratingSummary(stats: RatingGroupStats | undefined): {
  averageRating: number;
  ratingCount: number;
} {
  const ratingCount = stats?._count._all ?? 0;
  const totalScore = stats?._sum.value ?? 0;
  return {
    averageRating:
      ratingCount > 0 ? Number((totalScore / ratingCount).toFixed(1)) : 0,
    ratingCount,
  };
}

export function mapMovieBase(m: MovieBase) {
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
  };
}

export function moviePosterUrl(movieId: string) {
  return `/api/movies/${movieId}/poster`;
}

export function mapMovieListBase(m: MovieListBase) {
  const poster = m.poster?.trim();
  return {
    id: m.id,
    title: m.title,
    originalTitle: m.originalTitle,
    year: m.year,
    description: m.description,
    poster:
      !poster || poster.startsWith("data:")
        ? moviePosterUrl(m.id)
        : poster,
    backdrop: null as string | null,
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
  };
}
