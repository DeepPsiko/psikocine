import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { getSessionUser } from "@/lib/auth";
import {
  MOVIE_LIST_SELECT,
  mapMovieListBase,
  ratingSummary,
} from "@/lib/movie-select";
import { MovieItem } from "@/types";

export interface MovieListFilters {
  q?: string;
  genre?: string;
  yearFrom?: number;
  yearTo?: number;
  minRating?: number;
  sort?: string;
}

export async function getMoviesList(
  filters: MovieListFilters = {}
): Promise<MovieItem[]> {
  const q = filters.q || "";
  const genre = filters.genre || "";
  const { yearFrom, yearTo, minRating, sort = "newly_added" } = filters;

  const where: Prisma.MovieWhereInput = {};

  if (q) {
    where.OR = [
      { title: { contains: q } },
      { originalTitle: { contains: q } },
      { director: { contains: q } },
      { cast: { contains: q } },
    ];
  }

  if (genre) {
    where.genres = {
      some: {
        genre: {
          OR: [
            { slug: genre.toLowerCase() },
            { name: { equals: genre } },
          ],
        },
      },
    };
  }

  if (yearFrom || yearTo) {
    const yearFilter: Prisma.IntFilter = {};
    if (yearFrom) yearFilter.gte = yearFrom;
    if (yearTo) yearFilter.lte = yearTo;
    where.year = yearFilter;
  }

  let orderBy: Prisma.MovieOrderByWithRelationInput = { createdAt: "desc" };
  if (sort === "recent") orderBy = { year: "desc" };
  if (sort === "oldest") orderBy = { year: "asc" };

  const userDataPromise = getSessionUser().then(async (currentUser) => {
    if (!currentUser) {
      return {
        currentUser: null,
        userRatings: [] as { movieId: string; value: number }[],
        userFavorites: [] as { movieId: string }[],
        userWatchlists: [] as { movieId: string; isWatched: boolean }[],
      };
    }

    const [userRatings, userFavorites, userWatchlists] = await Promise.all([
      prisma.rating.findMany({
        where: { userId: currentUser.id },
        select: { movieId: true, value: true },
      }),
      prisma.favorite.findMany({
        where: { userId: currentUser.id },
        select: { movieId: true },
      }),
      prisma.watchlist.findMany({
        where: { userId: currentUser.id },
        select: { movieId: true, isWatched: true },
      }),
    ]);

    return { currentUser, userRatings, userFavorites, userWatchlists };
  });

  const [moviesRaw, ratingStats, userData] = await Promise.all([
    prisma.movie.findMany({
      where,
      orderBy,
      select: {
        ...MOVIE_LIST_SELECT,
        _count: { select: { reviews: true } },
      },
    }),
    prisma.rating.groupBy({
      by: ["movieId"],
      _count: { _all: true },
      _sum: { value: true },
    }),
    userDataPromise,
  ]);

  const { currentUser, userRatings, userFavorites, userWatchlists } = userData;

  const ratingStatsByMovie = new Map(ratingStats.map((s) => [s.movieId, s]));
  const userRatingByMovie = new Map(
    userRatings.map((r) => [r.movieId, r.value])
  );
  const favoriteMovieIds = new Set(userFavorites.map((f) => f.movieId));
  const watchlistByMovie = new Map(
    userWatchlists.map((w) => [w.movieId, w.isWatched])
  );

  let movies: MovieItem[] = moviesRaw.map((m) => {
    const { averageRating, ratingCount } = ratingSummary(
      ratingStatsByMovie.get(m.id)
    );

    const userRating = currentUser
      ? userRatingByMovie.get(m.id) ?? null
      : null;

    const isFavorite = currentUser ? favoriteMovieIds.has(m.id) : false;
    const inWatchlist = currentUser ? watchlistByMovie.has(m.id) : false;
    const isWatched = currentUser
      ? watchlistByMovie.get(m.id) || false
      : false;

    return {
      ...mapMovieListBase(m),
      averageRating,
      ratingCount,
      reviewCount: m._count.reviews,
      userRating,
      isFavorite,
      inWatchlist,
      isWatched,
    };
  });

  if (minRating) {
    movies = movies.filter((m) => m.averageRating >= minRating);
  }

  if (sort === "top_rated") {
    movies.sort(
      (a, b) =>
        b.averageRating - a.averageRating || b.ratingCount - a.ratingCount
    );
  } else if (sort === "most_voted") {
    movies.sort(
      (a, b) =>
        b.ratingCount - a.ratingCount || b.averageRating - a.averageRating
    );
  } else if (sort === "most_reviewed") {
    movies.sort(
      (a, b) => (b.reviewCount || 0) - (a.reviewCount || 0)
    );
  }

  return movies;
}
