import React from "react";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { prisma } from "@/lib/prisma";
import { getSessionUser } from "@/lib/auth";
import { MOVIE_BASE_SELECT, mapMovieBase } from "@/lib/movie-select";
import MovieDetailClient from "./MovieDetailClient";
import { MovieItem, ReviewItem } from "@/types";

export async function generateMetadata({
  params,
}: {
  params: { id: string };
}): Promise<Metadata> {
  const movie = await prisma.movie.findUnique({
    where: { id: params.id },
    select: { title: true, description: true, poster: true },
  });

  if (!movie) {
    return {
      title: "Película no encontrada — Psikos",
    };
  }

  return {
    title: `${movie.title} — Psikos`,
    description: `Información, calificaciones y opiniones de ${movie.title} en Psikos.`,
    openGraph: {
      title: `${movie.title} — Psikos`,
      description: `Información, calificaciones y opiniones de ${movie.title} en Psikos.`,
      images: [{ url: movie.poster }],
    },
  };
}

export default async function MovieDetailPage({
  params,
}: {
  params: { id: string };
}) {
  const currentUser = await getSessionUser();

  const movie = await prisma.movie.findUnique({
    where: { id: params.id },
    select: {
      ...MOVIE_BASE_SELECT,
      ratings: {
        select: { userId: true, value: true },
      },
      reviews: {
        where: { isHidden: false },
        orderBy: { createdAt: "desc" },
        select: {
          id: true,
          content: true,
          hasSpoiler: true,
          isHidden: true,
          userId: true,
          movieId: true,
          createdAt: true,
          user: {
            select: { id: true, name: true, username: true, avatar: true, role: true },
          },
          _count: { select: { likes: true } },
          likes: {
            where: { userId: currentUser?.id ?? "__anonymous__" },
            select: { id: true },
          },
          replies: {
            orderBy: { createdAt: "asc" },
            select: {
              id: true,
              content: true,
              userId: true,
              reviewId: true,
              createdAt: true,
              user: { select: { id: true, name: true, username: true, avatar: true } },
            },
          },
        },
      },
      favorites: {
        where: { userId: currentUser?.id ?? "__anonymous__" },
        select: { id: true },
      },
      watchlists: {
        where: { userId: currentUser?.id ?? "__anonymous__" },
        select: { isWatched: true },
      },
    },
  });

  if (!movie) {
    notFound();
  }

  const ratingCount = movie.ratings.length;
  const totalScore = movie.ratings.reduce((acc, curr) => acc + curr.value, 0);
  const averageRating = ratingCount > 0 ? Number((totalScore / ratingCount).toFixed(1)) : 0;

  // Breakdown distribution
  const counts = [0, 0, 0, 0, 0];
  movie.ratings.forEach((r) => {
    const star = Math.min(5, Math.max(1, Math.round(r.value)));
    counts[star - 1]++;
  });

  const distribution = [5, 4, 3, 2, 1].map((star) => {
    const count = counts[star - 1];
    const percentage = ratingCount > 0 ? Math.round((count / ratingCount) * 100) : 0;
    return { star, count, percentage };
  });

  const userRating = currentUser
    ? movie.ratings.find((r) => r.userId === currentUser.id)?.value || null
    : null;

  const isFavorite = currentUser ? (movie.favorites?.length || 0) > 0 : false;
  const inWatchlist = currentUser ? (movie.watchlists?.length || 0) > 0 : false;
  const isWatched = currentUser ? movie.watchlists?.[0]?.isWatched || false : false;

  const initialMovie: MovieItem = {
    ...mapMovieBase(movie),
    averageRating,
    ratingCount,
    ratingDistribution: distribution,
    userRating,
    isFavorite,
    inWatchlist,
    isWatched,
  };

  const initialReviews: ReviewItem[] = movie.reviews.map((rev) => {
    const revUserRating = movie.ratings.find((r) => r.userId === rev.userId)?.value || null;
    const hasLiked = currentUser ? rev.likes.length > 0 : false;

    return {
      id: rev.id,
      content: rev.content,
      hasSpoiler: rev.hasSpoiler,
      isHidden: rev.isHidden,
      userId: rev.userId,
      movieId: rev.movieId,
      createdAt: rev.createdAt.toISOString(),
      user: rev.user,
      userRating: revUserRating,
      likesCount: rev._count.likes,
      hasLiked,
      replies: rev.replies.map((rep) => ({
        id: rep.id,
        content: rep.content,
        userId: rep.userId,
        reviewId: rep.reviewId,
        createdAt: rep.createdAt.toISOString(),
        user: rep.user,
      })),
    };
  });

  return (
    <MovieDetailClient
      initialMovie={initialMovie}
      initialReviews={initialReviews}
      currentUser={currentUser}
    />
  );
}
