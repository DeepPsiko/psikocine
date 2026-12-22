import { cache } from "react";
import { unstable_cache } from "next/cache";
import { prisma } from "@/lib/prisma";
import { MOVIE_BASE_SELECT, mapMovieBase } from "@/lib/movie-select";
import type { GenreItem, RatingDistribution, ReviewItem } from "@/types";

/**
 * Public movie detail payload (movie, aggregate ratings and visible reviews).
 * It never contains per-user flags, so it can be safely shared across requests.
 */
export interface MovieDetailPublic {
  movie: {
    id: string;
    title: string;
    originalTitle: string | null;
    year: number;
    description: string;
    poster: string;
    backdrop: string | null;
    duration: number;
    director: string;
    cast: string;
    country: string | null;
    trailerUrl: string | null;
    createdAt: string;
    genres: GenreItem[];
    averageRating: number;
    ratingCount: number;
    ratingDistribution: RatingDistribution[];
  };
  reviews: Omit<ReviewItem, "hasLiked">[];
}

async function buildMovieDetail(movieId: string): Promise<MovieDetailPublic | null> {
  const movie = await prisma.movie.findUnique({
    where: { id: movieId },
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
            select: {
              id: true,
              name: true,
              username: true,
              avatar: true,
              role: true,
            },
          },
          _count: { select: { likes: true } },
          replies: {
            orderBy: { createdAt: "asc" },
            select: {
              id: true,
              content: true,
              userId: true,
              reviewId: true,
              createdAt: true,
              user: {
                select: {
                  id: true,
                  name: true,
                  username: true,
                  avatar: true,
                },
              },
            },
          },
        },
      },
    },
  });

  if (!movie) return null;

  const ratingCount = movie.ratings.length;
  const totalScore = movie.ratings.reduce((acc, curr) => acc + curr.value, 0);
  const averageRating =
    ratingCount > 0 ? Number((totalScore / ratingCount).toFixed(1)) : 0;

  const counts = [0, 0, 0, 0, 0];
  const ratingByUser = new Map<string, number>();
  movie.ratings.forEach((rating) => {
    ratingByUser.set(rating.userId, rating.value);
    const star = Math.min(5, Math.max(1, Math.round(rating.value)));
    counts[star - 1]++;
  });

  const ratingDistribution = [5, 4, 3, 2, 1].map((star) => {
    const count = counts[star - 1];
    const percentage =
      ratingCount > 0 ? Math.round((count / ratingCount) * 100) : 0;
    return { star, count, percentage };
  });

  return {
    movie: {
      ...mapMovieBase(movie),
      averageRating,
      ratingCount,
      ratingDistribution,
    },
    reviews: movie.reviews.map((review) => ({
      id: review.id,
      content: review.content,
      hasSpoiler: review.hasSpoiler,
      isHidden: review.isHidden,
      userId: review.userId,
      movieId: review.movieId,
      createdAt: review.createdAt.toISOString(),
      user: review.user,
      userRating: ratingByUser.get(review.userId) ?? null,
      likesCount: review._count.likes,
      replies: review.replies.map((reply) => ({
        id: reply.id,
        content: reply.content,
        userId: reply.userId,
        reviewId: reply.reviewId,
        createdAt: reply.createdAt.toISOString(),
        user: reply.user,
      })),
    })),
  };
}

const getCachedMovieDetail = unstable_cache(
  buildMovieDetail,
  ["movie-detail"],
  {
    revalidate: 60,
    tags: ["movie-catalog", "reviews"],
  }
);

// Deduplicates the metadata + page calls made during the same request.
export const getMovieDetailPublic = cache((movieId: string) =>
  getCachedMovieDetail(movieId)
);
