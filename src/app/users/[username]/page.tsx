import React from "react";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { prisma } from "@/lib/prisma";
import { getSessionUser } from "@/lib/auth";
import { MOVIE_BASE_SELECT, MovieBase, mapMovieBase, ratingSummary } from "@/lib/movie-select";
import UserProfileClient from "./UserProfileClient";
import { MovieItem, ReviewItem } from "@/types";

export async function generateMetadata({
  params,
}: {
  params: { username: string };
}): Promise<Metadata> {
  const user = await prisma.user.findUnique({
    where: { username: params.username.toLowerCase() },
    select: { name: true, username: true, bio: true },
  });

  if (!user) {
    return {
      title: "Usuario no encontrado — Psikos",
    };
  }

  return {
    title: `${user.name} (@${user.username}) — Psikos Cine`,
    description: user.bio || `Perfil y catálogo calificado de ${user.name} en el club de cine Psikos.`,
  };
}

export const revalidate = 0;

export default async function UserProfilePage({
  params,
}: {
  params: { username: string };
}) {
  const currentUser = await getSessionUser();

  const [user, ratingStats] = await Promise.all([
    prisma.user.findUnique({
      where: { username: params.username.toLowerCase() },
      select: {
        id: true,
        name: true,
        username: true,
        email: true,
        avatar: true,
        bio: true,
        role: true,
        isBlocked: true,
        createdAt: true,
        ratings: {
          orderBy: { value: "desc" },
          select: {
            movieId: true,
            value: true,
            movie: { select: MOVIE_BASE_SELECT },
          },
        },
        favorites: {
          select: {
            movie: { select: MOVIE_BASE_SELECT },
          },
        },
        watchlists: {
          select: {
            isWatched: true,
            movie: { select: MOVIE_BASE_SELECT },
          },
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
            movie: {
              select: { id: true, title: true, year: true, poster: true },
            },
            _count: { select: { likes: true } },
            likes: {
              where: { userId: currentUser?.id ?? "__anonymous__" },
              select: { id: true },
            },
            replies: {
              select: {
                id: true,
                content: true,
                userId: true,
                reviewId: true,
                createdAt: true,
                user: {
                  select: { id: true, name: true, username: true, avatar: true },
                },
              },
            },
          },
        },
      },
    }),
    prisma.rating.groupBy({
      by: ["movieId"],
      _count: { _all: true },
      _sum: { value: true },
    }),
  ]);

  if (!user || user.isBlocked) {
    notFound();
  }

  const ratingStatsByMovie = new Map(ratingStats.map((s) => [s.movieId, s]));

  const ratingsCount = user.ratings.length;
  const totalScore = user.ratings.reduce((acc, curr) => acc + curr.value, 0);
  const averageGiven = ratingsCount > 0 ? (totalScore / ratingsCount).toFixed(1) : "—";
  const watchedCount = user.watchlists.filter((w) => w.isWatched).length;

  const mapMovie = (m: MovieBase): MovieItem => ({
    ...mapMovieBase(m),
    ...ratingSummary(ratingStatsByMovie.get(m.id)),
  });

  const favorites = user.favorites.map((f) => mapMovie(f.movie));
  const watched = user.watchlists.filter((w) => w.isWatched).map((w) => mapMovie(w.movie));
  const pending = user.watchlists.filter((w) => !w.isWatched).map((w) => mapMovie(w.movie));
  const topRated = user.ratings.map((r) => mapMovie(r.movie));

  const reviews: ReviewItem[] = user.reviews.map((r) => ({
    id: r.id,
    content: r.content,
    hasSpoiler: r.hasSpoiler,
    isHidden: r.isHidden,
    userId: r.userId,
    movieId: r.movieId,
    createdAt: r.createdAt.toISOString(),
    movie: r.movie
      ? {
          id: r.movie.id,
          title: r.movie.title,
          year: r.movie.year,
          poster: r.movie.poster,
        }
      : undefined,
    user: {
      id: user.id,
      name: user.name,
      username: user.username,
      avatar: user.avatar,
      role: user.role,
    },
    userRating: user.ratings.find((rt) => rt.movieId === r.movieId)?.value || null,
    likesCount: r._count.likes,
    hasLiked: currentUser ? r.likes.length > 0 : false,
    replies: r.replies.map((rep) => ({
      id: rep.id,
      content: rep.content,
      userId: rep.userId,
      reviewId: rep.reviewId,
      createdAt: rep.createdAt.toISOString(),
      user: rep.user,
    })),
  }));

  const safeProfileUser = {
    id: user.id,
    name: user.name,
    username: user.username,
    email: user.email,
    avatar: user.avatar,
    bio: user.bio,
    role: user.role as any,
    isBlocked: user.isBlocked,
    createdAt: user.createdAt.toISOString(),
    averageGiven,
    ratingsCount,
    watchedCount,
    reviewsCount: user.reviews.length,
  };

  return (
    <UserProfileClient
      profileUser={safeProfileUser}
      currentUser={currentUser}
      favorites={favorites}
      watched={watched}
      pending={pending}
      topRated={topRated}
      reviews={reviews}
    />
  );
}
