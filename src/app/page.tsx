import React from "react";
import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { getSessionUser } from "@/lib/auth";
import { findCurrentSaturdayEvent, formatSaturdayEvent } from "@/lib/saturday";
import SaturdayHero from "@/components/SaturdayHero";
import MovieCard from "@/components/MovieCard";
import ReviewCard from "@/components/ReviewCard";
import UserAvatar from "@/components/UserAvatar";
import { ArrowRight, Film } from "lucide-react";
import { MovieItem, SaturdayEventItem, ReviewItem } from "@/types";

function SectionHeader({
  eyebrow,
  title,
  href,
  linkLabel,
}: {
  eyebrow?: string;
  title: string;
  href?: string;
  linkLabel?: string;
}) {
  return (
    <div className="flex items-end justify-between gap-6 border-b border-white/[0.07] pb-4">
      <div className="min-w-0">
        {eyebrow && (
          <div className="flex items-center gap-3">
            <span
              aria-hidden="true"
              className="h-px w-7 bg-gradient-to-r from-transparent to-indigo-400/70"
            />
            <p className="font-serif text-sm italic leading-none text-indigo-200/80">
              {eyebrow}
            </p>
          </div>
        )}
        <h2
          className={`text-2xl font-black tracking-[-0.025em] text-white sm:text-[28px] ${
            eyebrow ? "mt-2.5" : ""
          }`}
        >
          {title}
        </h2>
      </div>

      {href && linkLabel && (
        <Link
          href={href}
          className="group inline-flex shrink-0 items-center gap-2 pb-1 text-[10.5px] font-semibold uppercase tracking-[0.18em] text-slate-400 transition-colors duration-300 hover:text-slate-100"
        >
          <span>{linkLabel}</span>
          <span className="flex h-7 w-7 items-center justify-center rounded-full border border-white/10 bg-white/[0.03] transition-colors duration-300 group-hover:border-indigo-400/40 group-hover:bg-indigo-400/10 group-hover:text-indigo-200">
            <ArrowRight className="h-3.5 w-3.5 transition-transform duration-300 group-hover:translate-x-0.5" />
          </span>
        </Link>
      )}
    </div>
  );
}

export const revalidate = 0; // Dynamic data

export default async function HomePage() {
  const currentUser = await getSessionUser();
  const userId = currentUser?.id ?? null;

  // All independent data is fetched in parallel to minimize round-trips.
  const [
    rawSaturday,
    rawPastSaturdays,
    rawMovies,
    ratingStats,
    reviewStats,
    userFavorites,
    userWatchlists,
    rawReviews,
    rawUsers,
  ] = await Promise.all([
    // 1. Active/scheduled Saturday event, or latest finished one
    findCurrentSaturdayEvent(),
    // Previous Saturday picks (shown in the hero while there is no confirmed movie)
    prisma.saturdayEvent.findMany({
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
    }),
    // 2. Movies with minimal scalar fields (aggregates are queried separately)
    prisma.movie.findMany({
      orderBy: { createdAt: "desc" },
      select: {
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
          select: { genre: { select: { id: true, name: true, slug: true } } },
        },
      },
    }),
    prisma.rating.groupBy({
      by: ["movieId"],
      _count: { _all: true },
      _sum: { value: true },
    }),
    prisma.review.groupBy({
      by: ["movieId"],
      _count: { _all: true },
    }),
    userId
      ? prisma.favorite.findMany({
          where: { userId },
          select: { movieId: true },
        })
      : Promise.resolve([] as { movieId: string }[]),
    userId
      ? prisma.watchlist.findMany({
          where: { userId },
          select: { movieId: true, isWatched: true },
        })
      : Promise.resolve([] as { movieId: string; isWatched: boolean }[]),
    // 3. Recent Reviews
    prisma.review.findMany({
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
        likes: { where: { userId: userId ?? "" }, select: { id: true } },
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
    // 4. Top Psikos Members ranking
    prisma.user.findMany({
      where: { isBlocked: false },
      select: {
        id: true,
        name: true,
        username: true,
        avatar: true,
        role: true,
        _count: { select: { ratings: true, reviews: true, favorites: true } },
      },
    }),
  ]);

  const saturdayEvent: SaturdayEventItem | null = rawSaturday
    ? formatSaturdayEvent(rawSaturday, userId)
    : null;

  const pastMovies = rawPastSaturdays
    .filter((s) => s.winnerMovie && s.id !== rawSaturday?.id)
    .slice(0, 10)
    .flatMap((s) => (s.winnerMovie ? [s.winnerMovie] : []))
    .filter((m, i, arr) => arr.findIndex((x) => x.id === m.id) === i);

  const ratingStatsByMovie = new Map(ratingStats.map((s) => [s.movieId, s]));
  const reviewCountByMovie = new Map(
    reviewStats.map((s) => [s.movieId, s._count._all])
  );
  const favoriteMovieIds = new Set(userFavorites.map((f) => f.movieId));
  const watchlistByMovie = new Map(userWatchlists.map((w) => [w.movieId, w.isWatched]));

  const allMovies: MovieItem[] = rawMovies.map((m) => {
    const stat = ratingStatsByMovie.get(m.id);
    const ratingCount = stat?._count._all ?? 0;
    const totalScore = stat?._sum.value ?? 0;
    const averageRating = ratingCount > 0 ? Number((totalScore / ratingCount).toFixed(1)) : 0;
    const isFavorite = currentUser ? favoriteMovieIds.has(m.id) : false;
    const inWatchlist = currentUser ? watchlistByMovie.has(m.id) : false;
    const isWatched = currentUser ? watchlistByMovie.get(m.id) || false : false;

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
      reviewCount: reviewCountByMovie.get(m.id) ?? 0,
      isFavorite,
      inWatchlist,
      isWatched,
    };
  });

  // Popular movies (ratingCount desc)
  const popularMovies = [...allMovies]
    .sort((a, b) => b.ratingCount - a.ratingCount || b.averageRating - a.averageRating)
    .slice(0, 6);

  // Top rated movies (averageRating desc, min 1 rating)
  const topRatedMovies = [...allMovies]
    .filter((m) => m.ratingCount > 0)
    .sort((a, b) => b.averageRating - a.averageRating || b.ratingCount - a.ratingCount)
    .slice(0, 6);

  // Recently added movies
  const recentMovies = [...allMovies].slice(0, 6);

  const recentReviews: (ReviewItem & { movie: { id: string; title: string; poster: string; year: number } })[] =
    rawReviews.map((r) => ({
      id: r.id,
      content: r.content,
      hasSpoiler: r.hasSpoiler,
      isHidden: r.isHidden,
      userId: r.userId,
      movieId: r.movieId,
      createdAt: r.createdAt.toISOString(),
      user: r.user,
      movie: r.movie,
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

  const topUsers = rawUsers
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

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-16">
      {/* 1. Hero del próximo sábado */}
      <section>
        <SaturdayHero event={saturdayEvent} pastMovies={pastMovies} />
      </section>

      {/* 2. Películas Populares */}
      <section className="space-y-7">
        <SectionHeader
          title="Películas Populares"
          href="/movies?sort=most_voted"
          linkLabel="Ver todas"
        />

        <div className="grid grid-cols-2 gap-x-4 gap-y-8 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6">
          {popularMovies.map((movie) => (
            <MovieCard key={movie.id} movie={movie} />
          ))}
        </div>
      </section>

      {/* 3. Mejor calificadas */}
      <section className="space-y-7">
        <SectionHeader
          title="Mejor Calificadas"
          href="/movies?sort=top_rated"
          linkLabel="Ver ranking completo"
        />

        <div className="grid grid-cols-2 gap-x-4 gap-y-8 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6">
          {topRatedMovies.map((movie) => (
            <MovieCard key={movie.id} movie={movie} />
          ))}
        </div>
      </section>

      {/* 4. Agregadas recientemente */}
      <section className="space-y-7">
        <SectionHeader
          title="Agregadas Recientemente"
          href="/movies?sort=newly_added"
          linkLabel="Explorar catálogo"
        />

        <div className="grid grid-cols-2 gap-x-4 gap-y-8 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6">
          {recentMovies.map((movie) => (
            <MovieCard key={movie.id} movie={movie} />
          ))}
        </div>
      </section>

      {/* 5. Opiniones Recientes & Ranking de Psikos (Split Grid) */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Opiniones Recientes (2 cols) */}
        <div className="lg:col-span-2 space-y-6">
          <SectionHeader title="Opiniones Recientes" />

          <div className="space-y-4">
            {recentReviews.length === 0 ? (
              <div className="bg-psiko-card rounded-2xl p-8 border border-psiko-border text-center text-slate-400 text-sm">
                No hay opiniones registradas aún. ¡Sé el primero en calificar una película!
              </div>
            ) : (
              recentReviews.map((review) => (
                <div key={review.id} className="space-y-2">
                  <div className="flex items-center gap-2 text-xs text-slate-400 px-1">
                    <span>Sobre</span>
                    <Link
                      href={`/movies/${review.movieId}`}
                      className="font-bold text-indigo-400 hover:underline flex items-center gap-1"
                    >
                      <Film className="w-3 h-3" /> {review.movie.title} ({review.movie.year})
                    </Link>
                  </div>
                  <ReviewCard
                    review={review}
                    currentUser={currentUser}
                    flat
                  />
                </div>
              ))
            )}
          </div>
        </div>

        {/* Ranking de Psikos (1 col) */}
        <div className="space-y-6">
          <SectionHeader
            title="Ranking de Psikos"
            href="/rankings"
            linkLabel="Ver más"
          />

          <div className="divide-y divide-white/[0.05]">
            {topUsers.map((u, i) => {
              const medals = ["🥇", "🥈", "🥉"];
              const medal = i < 3 ? medals[i] : `#${i + 1}`;

              return (
                <Link
                  key={u.id}
                  href={`/users/${u.username}`}
                  className="group flex items-center justify-between rounded-xl px-3 py-3.5 transition-colors hover:bg-white/[0.03]"
                >
                  <div className="flex items-center gap-3">
                    <span className="text-sm font-black text-slate-400 w-6 text-center">
                      {medal}
                    </span>
                    <UserAvatar
                      src={u.avatar}
                      name={u.name}
                      className="w-10 h-10 text-sm border border-slate-700 group-hover:border-indigo-400 transition-colors"
                    />
                    <div>
                      <p className="text-sm font-bold text-white group-hover:text-indigo-400 transition-colors">
                        {u.name}
                      </p>
                      <p className="text-xs text-slate-500">@{u.username}</p>
                    </div>
                  </div>

                  <div className="text-right">
                    <p className="text-xs font-bold text-indigo-400">{u.ratedCount} votos</p>
                    <p className="text-[10px] text-slate-500">{u.reviewsCount} opiniones</p>
                  </div>
                </Link>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
