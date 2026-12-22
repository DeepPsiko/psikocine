import { unstable_cache } from "next/cache";
import { prisma } from "@/lib/prisma";

export interface HomeReview {
  id: string;
  content: string;
  hasSpoiler: boolean;
  isHidden: boolean;
  userId: string;
  movieId: string;
  createdAt: string;
  user: {
    id: string;
    name: string;
    username: string;
    avatar: string | null;
    role: string;
  };
  movie: {
    id: string;
    title: string;
    poster: string;
    year: number;
  };
  likesCount: number;
  hasLiked: boolean;
  replies: {
    id: string;
    content: string;
    userId: string;
    reviewId: string;
    createdAt: string;
    user: {
      id: string;
      name: string;
      username: string;
      avatar: string | null;
    };
  }[];
}

async function buildHomeReviews(): Promise<HomeReview[]> {
  const reviews = await prisma.review.findMany({
    where: { isHidden: false },
    take: 4,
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
      movie: {
        select: { id: true, title: true, poster: true, year: true },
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
  });

  return reviews.map((r) => ({
    id: r.id,
    content: r.content,
    hasSpoiler: r.hasSpoiler,
    isHidden: r.isHidden,
    userId: r.userId,
    movieId: r.movieId,
    createdAt: r.createdAt.toISOString(),
    user: r.user,
    movie: {
      ...r.movie,
      poster: r.movie.poster.startsWith("data:")
        ? `/api/movies/${r.movie.id}/poster`
        : r.movie.poster,
    },
    likesCount: r._count.likes,
    hasLiked: false,
    replies: r.replies.map((rep) => ({
      id: rep.id,
      content: rep.content,
      userId: rep.userId,
      reviewId: rep.reviewId,
      createdAt: rep.createdAt.toISOString(),
      user: rep.user,
    })),
  }));
}

export const getHomeReviews = unstable_cache(
  buildHomeReviews,
  ["home-reviews"],
  {
    revalidate: 60,
    tags: ["reviews"],
  }
);

export interface PastSaturdayEvent {
  id: string;
  winnerMovie: {
    id: string;
    title: string;
    poster: string;
    year: number;
  };
}

async function buildPastSaturdayEvents(): Promise<PastSaturdayEvent[]> {
  const events = await prisma.saturdayEvent.findMany({
    where: {
      winnerMovieId: { not: null },
      status: { in: ["FINISHED", "ENDED"] },
    },
    orderBy: { date: "desc" },
    take: 11,
    select: {
      id: true,
      winnerMovie: {
        select: { id: true, title: true, poster: true, year: true },
      },
    },
  });

  return events
    .filter((event) => event.winnerMovie !== null)
    .map((event) => ({
      id: event.id,
      winnerMovie: {
        ...event.winnerMovie!,
        poster: event.winnerMovie!.poster.startsWith("data:")
          ? `/api/movies/${event.winnerMovie!.id}/poster`
          : event.winnerMovie!.poster,
      },
    }));
}

export const getPastSaturdayEvents = unstable_cache(
  buildPastSaturdayEvents,
  ["home-past-saturdays"],
  {
    revalidate: 60,
    tags: ["saturday-events"],
  }
);

export interface HomeTopUser {
  id: string;
  name: string;
  username: string;
  avatar: string | null;
  role: string;
  ratedCount: number;
  reviewsCount: number;
  favoritesCount: number;
  activityScore: number;
}

async function buildHomeTopUsers(): Promise<HomeTopUser[]> {
  const users = await prisma.user.findMany({
    where: { isBlocked: false },
    select: {
      id: true,
      name: true,
      username: true,
      avatar: true,
      role: true,
      _count: { select: { ratings: true, reviews: true, favorites: true } },
    },
  });

  return users
    .map((u) => {
      const ratedCount = u._count.ratings;
      const reviewsCount = u._count.reviews;
      const favoritesCount = u._count.favorites;
      return {
        id: u.id,
        name: u.name,
        username: u.username,
        avatar: u.avatar,
        role: u.role,
        ratedCount,
        reviewsCount,
        favoritesCount,
        activityScore: ratedCount * 2 + reviewsCount * 3 + favoritesCount,
      };
    })
    .sort((a, b) => b.activityScore - a.activityScore)
    .slice(0, 5);
}

export const getHomeTopUsers = unstable_cache(
  buildHomeTopUsers,
  ["home-top-users"],
  {
    revalidate: 60,
    tags: ["home-users"],
  }
);
