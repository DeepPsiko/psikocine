import React from "react";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { prisma } from "@/lib/prisma";
import { getSessionUser } from "@/lib/auth";
import { getMovieDetailPublic } from "@/lib/movie-detail";
import MovieDetailClient from "./MovieDetailClient";
import { MovieItem, ReviewItem } from "@/types";

export async function generateMetadata({
  params,
}: {
  params: { id: string };
}): Promise<Metadata> {
  const detail = await getMovieDetailPublic(params.id);

  if (!detail) {
    return {
      title: "Película no encontrada — Psikos",
    };
  }

  const { movie } = detail;
  const poster = movie.poster.startsWith("data:")
    ? `/api/movies/${movie.id}/poster`
    : movie.poster;

  return {
    title: `${movie.title} — Psikos`,
    description: `Información, calificaciones y opiniones de ${movie.title} en Psikos.`,
    openGraph: {
      title: `${movie.title} — Psikos`,
      description: `Información, calificaciones y opiniones de ${movie.title} en Psikos.`,
      images: [{ url: poster }],
    },
  };
}

export default async function MovieDetailPage({
  params,
}: {
  params: { id: string };
}) {
  const currentUser = await getSessionUser();
  const detail = await getMovieDetailPublic(params.id);

  if (!detail) {
    notFound();
  }

  const { movie: publicMovie, reviews: publicReviews } = detail;

  // User-specific state is always fetched fresh, outside the shared cache.
  let userRating: number | null = null;
  let isFavorite = false;
  let inWatchlist = false;
  let isWatched = false;
  const likedReviewIds = new Set<string>();

  if (currentUser) {
    const reviewIds = publicReviews.map((review) => review.id);
    const [rating, favorite, watchlist, likes] = await Promise.all([
      prisma.rating.findUnique({
        where: {
          userId_movieId: {
            userId: currentUser.id,
            movieId: publicMovie.id,
          },
        },
        select: { value: true },
      }),
      prisma.favorite.findUnique({
        where: {
          userId_movieId: {
            userId: currentUser.id,
            movieId: publicMovie.id,
          },
        },
        select: { id: true },
      }),
      prisma.watchlist.findUnique({
        where: {
          userId_movieId: {
            userId: currentUser.id,
            movieId: publicMovie.id,
          },
        },
        select: { isWatched: true },
      }),
      reviewIds.length > 0
        ? prisma.reviewLike.findMany({
            where: {
              userId: currentUser.id,
              reviewId: { in: reviewIds },
            },
            select: { reviewId: true },
          })
        : Promise.resolve([] as { reviewId: string }[]),
    ]);

    userRating = rating?.value ?? null;
    isFavorite = !!favorite;
    inWatchlist = !!watchlist;
    isWatched = watchlist?.isWatched ?? false;
    likes.forEach((like) => likedReviewIds.add(like.reviewId));
  }

  const initialMovie: MovieItem = {
    ...publicMovie,
    userRating,
    isFavorite,
    inWatchlist,
    isWatched,
  };

  const initialReviews: ReviewItem[] = publicReviews.map((review) => ({
    ...review,
    hasLiked: likedReviewIds.has(review.id),
  }));

  return (
    <MovieDetailClient
      initialMovie={initialMovie}
      initialReviews={initialReviews}
      currentUser={currentUser}
    />
  );
}
