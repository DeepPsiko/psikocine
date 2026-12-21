import React from "react";
import { redirect } from "next/navigation";
import type { Metadata } from "next";
import { prisma } from "@/lib/prisma";
import { getSessionUser } from "@/lib/auth";
import { MOVIE_BASE_SELECT, mapMovieBase, ratingSummary } from "@/lib/movie-select";
import AdminClient from "./AdminClient";
import { MovieItem, SafeUser, SaturdayEventItem, ReviewItem } from "@/types";

export const metadata: Metadata = {
  title: "Panel de Administración — Psikos Cine",
  description: "Panel de administración y control del club de cine Psikos.",
};

export const revalidate = 0;

export default async function AdminPage() {
  const currentUser = await getSessionUser();
  if (!currentUser) {
    redirect("/login");
  }
  if (currentUser.role !== "ADMIN") {
    redirect("/");
  }

  // Fetch all admin data in parallel with minimal selections
  const [rawMovies, ratingStats, rawUsers, rawReviews, rawSaturdays] =
    await Promise.all([
      // 1. Movies
      prisma.movie.findMany({
        orderBy: { createdAt: "desc" },
        select: {
          ...MOVIE_BASE_SELECT,
          _count: { select: { reviews: true } },
        },
      }),
      prisma.rating.groupBy({
        by: ["movieId"],
        _count: { _all: true },
        _sum: { value: true },
      }),
      // 2. Users (never select password)
      prisma.user.findMany({
        orderBy: { createdAt: "desc" },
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
        },
      }),
      // 3. Reviews
      prisma.review.findMany({
        orderBy: { createdAt: "desc" },
        take: 50,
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
          movie: {
            select: { title: true },
          },
          _count: { select: { likes: true } },
          replies: {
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
      }),
      // 4. Saturdays
      prisma.saturdayEvent.findMany({
        orderBy: { date: "desc" },
        select: {
          id: true,
          title: true,
          date: true,
          votingDeadline: true,
          status: true,
          winnerMovieId: true,
          notes: true,
          _count: { select: { votes: true } },
          winnerMovie: {
            select: MOVIE_BASE_SELECT,
          },
          candidates: {
            select: {
              id: true,
              saturdayId: true,
              movieId: true,
              proposedById: true,
              movie: { select: MOVIE_BASE_SELECT },
              proposedBy: {
                select: { id: true, name: true, username: true, avatar: true },
              },
              _count: { select: { votes: true } },
            },
          },
        },
      }),
    ]);

  const ratingStatsByMovie = new Map(ratingStats.map((s) => [s.movieId, s]));

  const formattedMovies: MovieItem[] = rawMovies.map((m) => {
    const { averageRating, ratingCount } = ratingSummary(
      ratingStatsByMovie.get(m.id)
    );

    return {
      ...mapMovieBase(m),
      averageRating,
      ratingCount,
      reviewCount: m._count.reviews,
    };
  });

  const formattedUsers: SafeUser[] = rawUsers.map((u) => ({
    id: u.id,
    name: u.name,
    username: u.username,
    email: u.email,
    avatar: u.avatar,
    bio: u.bio,
    role: u.role as any,
    isBlocked: u.isBlocked,
    createdAt: u.createdAt.toISOString(),
  }));

  const formattedReviews = rawReviews.map((r) => ({
    id: r.id,
    content: r.content,
    hasSpoiler: r.hasSpoiler,
    isHidden: r.isHidden,
    userId: r.userId,
    movieId: r.movieId,
    movieTitle: r.movie.title,
    createdAt: r.createdAt.toISOString(),
    user: r.user,
    likesCount: r._count.likes,
    replies: r.replies.map((rep) => ({
      id: rep.id,
      content: rep.content,
      userId: rep.userId,
      reviewId: rep.reviewId,
      createdAt: rep.createdAt.toISOString(),
      user: rep.user,
    })),
  }));

  const formattedSaturdays: SaturdayEventItem[] = rawSaturdays.map((s) => {
    const totalVotes = s._count.votes;
    return {
      id: s.id,
      title: s.title,
      date: s.date.toISOString(),
      votingDeadline: s.votingDeadline.toISOString(),
      status: s.status as any,
      winnerMovieId: s.winnerMovieId,
      winnerMovie: s.winnerMovie
        ? {
            ...mapMovieBase(s.winnerMovie),
            averageRating: 0,
            ratingCount: 0,
          }
        : null,
      notes: s.notes,
      totalVotes,
      candidates: s.candidates.map((c, i) => ({
        id: c.id,
        saturdayId: c.saturdayId,
        movieId: c.movieId,
        proposedById: c.proposedById,
        movie: {
          id: c.movie.id,
          title: c.movie.title,
          year: c.movie.year,
          poster: c.movie.poster,
          backdrop: c.movie.backdrop,
          director: c.movie.director,
          duration: c.movie.duration,
          genres: c.movie.genres.map((g) => ({
            genre: { id: g.genre.id, name: g.genre.name, slug: g.genre.slug },
          })),
        },
        proposedBy: c.proposedBy,
        votesCount: c._count.votes,
        percentage:
          totalVotes > 0 ? Math.round((c._count.votes / totalVotes) * 100) : 0,
        rank: i + 1,
      })),
    };
  });

  return (
    <AdminClient
      initialMovies={formattedMovies}
      initialUsers={formattedUsers}
      initialReviews={formattedReviews}
      initialSaturdays={formattedSaturdays}
    />
  );
}
