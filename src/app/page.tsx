import React from "react";
import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { getSessionUser } from "@/lib/auth";
import { getCurrentSaturdayEvent } from "@/lib/saturday";
import SaturdayHero from "@/components/SaturdayHero";
import MovieCard, { type MovieCardData } from "@/components/MovieCard";
import ReviewCard from "@/components/ReviewCard";
import UserAvatar from "@/components/UserAvatar";
import { getHomeCatalogue } from "@/lib/home-catalogue";
import {
  getHomeReviews,
  getHomeTopUsers,
  getPastSaturdayEvents,
} from "@/lib/home-data";
import { ArrowRight, Film } from "lucide-react";
import { ReviewItem } from "@/types";

export const dynamic = "force-dynamic";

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

export default async function HomePage() {
  const currentUser = await getSessionUser();
  const userId = currentUser?.id ?? null;

  // Public catalogue data is cached and revalidated on demand; user-specific
  // flags are always fetched fresh and never stored in shared caches.
  const [
    saturdayEvent,
    pastSaturdayEvents,
    catalogue,
    userFavorites,
    userWatchlists,
    homeReviews,
    userReviewLikes,
    topUsers,
  ] = await Promise.all([
    // 1. Active/scheduled Saturday event, or latest finished one
    getCurrentSaturdayEvent(userId),
    // Previous Saturday picks (the rail displays up to three)
    getPastSaturdayEvents(),
    getHomeCatalogue(),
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
    // 2. Recent Reviews
    getHomeReviews(),
    userId
      ? prisma.reviewLike.findMany({
          where: { userId },
          select: { reviewId: true },
        })
      : Promise.resolve([] as { reviewId: string }[]),
    // 3. Top Psikos Members ranking
    getHomeTopUsers(),
  ]);

  const pastMovies = pastSaturdayEvents
    .filter((s) => s.id !== saturdayEvent?.id)
    .flatMap((s) => (s.winnerMovie ? [s.winnerMovie] : []))
    .filter((m, i, arr) => arr.findIndex((x) => x.id === m.id) === i)
    .slice(0, 10);

  const favoriteMovieIds = new Set(userFavorites.map((f) => f.movieId));
  const watchlistByMovie = new Map(userWatchlists.map((w) => [w.movieId, w.isWatched]));

  const withUserFlags = (movies: MovieCardData[]): MovieCardData[] =>
    movies.map((movie) => ({
      ...movie,
      isFavorite: currentUser ? favoriteMovieIds.has(movie.id) : false,
      isWatched: currentUser ? watchlistByMovie.get(movie.id) || false : false,
    }));

  const popularMovies = withUserFlags(catalogue.popular);
  const topRatedMovies = withUserFlags(catalogue.topRated);
  const recentMovies = withUserFlags(catalogue.recent);

  const likedReviewIds = new Set(userReviewLikes.map((like) => like.reviewId));
  const recentReviews: (ReviewItem & { movie: { id: string; title: string; poster: string; year: number } })[] =
    homeReviews.map((r) => ({
      ...r,
      hasLiked: currentUser ? likedReviewIds.has(r.id) : false,
    }));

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
                      <p className="text-xs text-psiko-muted">@{u.username}</p>
                    </div>
                  </div>

                  <div className="text-right">
                    <p className="text-xs font-bold text-indigo-400">{u.ratedCount} votos</p>
                    <p className="text-[10px] text-psiko-muted">{u.reviewsCount} opiniones</p>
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
