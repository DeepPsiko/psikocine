"use client";

import React, { useState } from "react";
import Image from "next/image";
import { Heart, Bookmark, CheckCircle2, Star } from "lucide-react";
import RatingWidget from "@/components/RatingWidget";
import ReviewCard from "@/components/ReviewCard";
import ReviewForm from "@/components/ReviewForm";
import MoviePoster from "@/components/MoviePoster";
import { useToast } from "@/components/Toast";
import { MovieItem, ReviewItem, SafeUser } from "@/types";
import { formatDuration } from "@/lib/utils";

interface MovieDetailClientProps {
  initialMovie: MovieItem;
  initialReviews: ReviewItem[];
  currentUser: SafeUser | null;
}

function SectionHeading({ title, id }: { title: string; id?: string }) {
  return (
    <h2
      id={id}
      className="text-2xl font-black tracking-[-0.025em] text-white sm:text-[28px]"
    >
      {title}
    </h2>
  );
}

export default function MovieDetailClient({
  initialMovie,
  initialReviews,
  currentUser,
}: MovieDetailClientProps) {
  const { toast } = useToast();
  const [movie, setMovie] = useState<MovieItem>(initialMovie);
  const [reviews, setReviews] = useState<ReviewItem[]>(initialReviews);

  const [isFavorite, setIsFavorite] = useState(initialMovie.isFavorite || false);
  const [inWatchlist, setInWatchlist] = useState(initialMovie.inWatchlist || false);
  const [isWatched, setIsWatched] = useState(initialMovie.isWatched || false);
  const [togglingFav, setTogglingFav] = useState(false);
  const [togglingWatch, setTogglingWatch] = useState(false);

  const handleToggleFavorite = async () => {
    if (!currentUser) {
      toast("Inicia sesión para agregar a favoritas", "error");
      return;
    }

    try {
      setTogglingFav(true);
      const res = await fetch(`/api/movies/${movie.id}/favorite`, { method: "POST" });
      const data = await res.json();
      if (res.ok) {
        setIsFavorite(data.isFavorite);
        toast(
          data.isFavorite ? "❤️ Agregada a tus favoritas" : "Eliminada de tus favoritas",
          data.isFavorite ? "success" : "info"
        );
      }
    } catch {
      toast("Error al actualizar favoritos", "error");
    } finally {
      setTogglingFav(false);
    }
  };

  const handleToggleWatchlist = async () => {
    if (!currentUser) {
      toast("Inicia sesión para guardar en tu lista", "error");
      return;
    }

    try {
      setTogglingWatch(true);
      const res = await fetch(`/api/movies/${movie.id}/watchlist`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ toggleWatched: false }),
      });
      const data = await res.json();
      if (res.ok) {
        setInWatchlist(data.inWatchlist);
        toast(
          data.inWatchlist ? "📌 Agregada a tu lista de pendientes" : "Eliminada de tu lista",
          data.inWatchlist ? "success" : "info"
        );
      }
    } catch {
      toast("Error al actualizar lista", "error");
    } finally {
      setTogglingWatch(false);
    }
  };

  const handleToggleWatched = async () => {
    if (!currentUser) {
      toast("Inicia sesión para marcar como vista", "error");
      return;
    }

    try {
      const res = await fetch(`/api/movies/${movie.id}/watchlist`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ toggleWatched: true }),
      });
      const data = await res.json();
      if (res.ok) {
        setIsWatched(data.isWatched);
        setInWatchlist(data.inWatchlist);
        toast(
          data.isWatched ? "👁️ Marcada como vista" : "Marcada como pendiente",
          "success"
        );
      }
    } catch {
      toast("Error al marcar como vista", "error");
    }
  };

  const handleRatingChanged = (
    newAvg: number,
    newCount: number,
    userRating: number | null
  ) => {
    setMovie((prev) => ({
      ...prev,
      averageRating: newAvg,
      ratingCount: newCount,
      userRating,
    }));
  };

  const handleReviewAdded = (newReview: ReviewItem) => {
    setReviews((prev) => [newReview, ...prev]);
  };

  const handleReviewDeleted = (id: string) => {
    setReviews((prev) => prev.filter((r) => r.id !== id));
  };

  const handleReviewUpdated = (updatedReview: ReviewItem) => {
    setReviews((prev) =>
      prev.map((r) => (r.id === updatedReview.id ? updatedReview : r))
    );
  };

  const castList = movie.cast
    .split(",")
    .map((actor) => actor.trim())
    .filter(Boolean);

  const backdropSrc = movie.backdrop || movie.poster;

  const actionButtonClass =
    "inline-flex h-10 items-center gap-2 rounded-[10px] border px-4 text-[12.5px] font-semibold transition-colors duration-200 disabled:cursor-wait disabled:opacity-60";
  const actionIdleClass =
    "border-white/[0.1] bg-white/[0.03] text-slate-200 hover:border-white/25 hover:text-white";

  return (
    <div className="pb-8">
      {/* Hero with cinematic backdrop */}
      <header className="relative isolate overflow-hidden">
        {backdropSrc && (
          <div aria-hidden="true" className="absolute inset-0 -z-10">
            {backdropSrc.startsWith("data:") ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={backdropSrc}
                alt=""
                className="h-full w-full object-cover object-center brightness-[0.7] contrast-105"
              />
            ) : (
              <Image
                src={backdropSrc}
                alt=""
                fill
                priority
                sizes="100vw"
                className="object-cover object-center brightness-[0.7] contrast-105"
              />
            )}
            <div className="absolute inset-0 bg-gradient-to-t from-psiko-dark via-psiko-dark/85 to-psiko-dark/20" />
            <div className="absolute inset-0 bg-gradient-to-r from-psiko-dark/90 via-psiko-dark/35 to-psiko-dark/70" />
          </div>
        )}

        <div className="mx-auto w-full max-w-7xl px-4 pb-4 pt-16 sm:px-6 sm:pt-24 lg:px-8 lg:pt-32">
          <div className="flex flex-col items-center gap-8 md:flex-row md:items-end md:gap-10">
            {/* Poster */}
            <div className="relative w-44 shrink-0 sm:w-52 lg:w-56">
              <div className="relative overflow-hidden rounded-2xl shadow-[0_28px_70px_-24px_rgba(0,0,0,0.95)] ring-1 ring-white/15">
                <MoviePoster
                  src={movie.poster}
                  title={movie.title}
                  year={movie.year}
                  priority
                  sizes="(min-width: 1024px) 224px, (min-width: 640px) 208px, 176px"
                  className="[&_img]:h-full [&_img]:w-full [&_img]:object-cover"
                />
              </div>
            </div>

            {/* Title and actions */}
            <div className="min-w-0 flex-1 text-center md:text-left">
              <h1 className="text-balance text-4xl font-black leading-[1.03] tracking-[-0.03em] text-white sm:text-5xl xl:text-[54px]">
                {movie.title}
              </h1>

              {movie.originalTitle && movie.originalTitle !== movie.title && (
                <p className="mt-2 font-serif text-[15px] italic text-slate-300">
                  {movie.originalTitle}
                </p>
              )}

              <div className="mt-4 flex flex-wrap items-center justify-center gap-x-3 gap-y-1.5 text-[13px] text-slate-300 md:justify-start">
                {movie.genres.map((genre, index) => (
                  <React.Fragment key={genre.id}>
                    {index > 0 && <span className="text-psiko-muted">/</span>}
                    <span className="font-semibold text-slate-100">{genre.name}</span>
                  </React.Fragment>
                ))}
                {movie.genres.length > 0 && (
                  <span className="text-psiko-muted">/</span>
                )}
                <span className="tabular-nums">{movie.year}</span>
                {movie.duration > 0 && (
                  <>
                    <span className="text-psiko-muted">/</span>
                    <span className="tabular-nums">{formatDuration(movie.duration)}</span>
                  </>
                )}
                {movie.country && (
                  <>
                    <span className="text-psiko-muted">/</span>
                    <span>{movie.country}</span>
                  </>
                )}
              </div>

              <div className="mt-4 flex flex-wrap items-center justify-center gap-x-3 gap-y-2 md:justify-start">
                <div className="flex items-center gap-1.5">
                  <Star
                    className={`h-4 w-4 ${
                      movie.averageRating > 0
                        ? "fill-amber-300 text-amber-300"
                        : "text-psiko-muted"
                    }`}
                  />
                  <span className="text-sm font-black tabular-nums text-white">
                    {movie.averageRating > 0 ? movie.averageRating.toFixed(1) : "—"}
                  </span>
                  <span className="text-[11px] text-psiko-muted">/ 5</span>
                </div>
                <span className="hidden h-3 w-px bg-white/10 sm:block" />
                <span className="text-xs text-psiko-muted">
                  {movie.ratingCount}{" "}
                  {movie.ratingCount === 1 ? "calificación" : "calificaciones"} ·{" "}
                  {reviews.length} {reviews.length === 1 ? "opinión" : "opiniones"}
                </span>
              </div>

              <div className="mt-6 flex flex-wrap items-center justify-center gap-2.5 md:justify-start">
                <button
                  type="button"
                  onClick={handleToggleFavorite}
                  disabled={togglingFav}
                  aria-pressed={isFavorite}
                  className={`${actionButtonClass} ${
                    isFavorite
                      ? "border-rose-400/30 bg-rose-400/[0.1] text-rose-200 hover:bg-rose-400/[0.14]"
                      : actionIdleClass
                  }`}
                >
                  <Heart className={`h-4 w-4 ${isFavorite ? "fill-current" : ""}`} />
                  <span>{isFavorite ? "En favoritas" : "Agregar a favoritas"}</span>
                </button>

                <button
                  type="button"
                  onClick={handleToggleWatchlist}
                  disabled={togglingWatch}
                  aria-pressed={inWatchlist}
                  className={`${actionButtonClass} ${
                    inWatchlist
                      ? "border-indigo-400/35 bg-indigo-400/[0.12] text-indigo-100 hover:bg-indigo-400/[0.16]"
                      : actionIdleClass
                  }`}
                >
                  <Bookmark className={`h-4 w-4 ${inWatchlist ? "fill-current" : ""}`} />
                  <span>{inWatchlist ? "En mi Watchlist" : "Quiero verla"}</span>
                </button>

                <button
                  type="button"
                  onClick={handleToggleWatched}
                  aria-pressed={isWatched}
                  className={`${actionButtonClass} ${
                    isWatched
                      ? "border-emerald-400/30 bg-emerald-400/[0.1] text-emerald-200 hover:bg-emerald-400/[0.14]"
                      : actionIdleClass
                  }`}
                >
                  <CheckCircle2 className="h-4 w-4" />
                  <span>{isWatched ? "Vista" : "Marcar como vista"}</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      </header>

      {/* Main content + sidebar */}
      <div className="mx-auto max-w-7xl px-4 pt-10 sm:px-6 sm:pt-12 lg:px-8">
        <div className="grid grid-cols-1 gap-12 lg:grid-cols-[minmax(0,1fr)_340px] lg:gap-14">
          <div className="min-w-0 space-y-12">
            {/* Sinopsis */}
            <section aria-labelledby="sinopsis-heading" className="space-y-4">
              <SectionHeading title="Sinopsis" id="sinopsis-heading" />
              <p className="whitespace-pre-line text-pretty text-[15px] leading-[1.8] text-slate-300/90">
                {movie.description}
              </p>
            </section>

            {/* Director & cast */}
            <section
              aria-labelledby="creditos-heading"
              className="space-y-6 border-t border-white/[0.07] pt-8"
            >
              <SectionHeading title="Créditos" id="creditos-heading" />

              <div className="grid gap-6 sm:grid-cols-[180px_minmax(0,1fr)] sm:gap-8">
                <div>
                  <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-psiko-muted">
                    Dirección
                  </p>
                  <p className="mt-2 font-serif text-lg italic leading-snug text-white">
                    {movie.director}
                  </p>
                </div>

                <div>
                  <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-psiko-muted">
                    Reparto principal
                  </p>
                  {castList.length > 0 ? (
                    <div className="mt-2.5 flex flex-wrap gap-2">
                      {castList.map((actor, index) => (
                        <span
                          key={`${actor}-${index}`}
                          className="rounded-full border border-white/[0.07] bg-white/[0.02] px-3 py-1 text-xs text-slate-300"
                        >
                          {actor}
                        </span>
                      ))}
                    </div>
                  ) : (
                    <p className="mt-2 text-sm text-psiko-muted">Sin datos de reparto.</p>
                  )}
                </div>
              </div>
            </section>

            {/* Reviews */}
            <section
              id="opiniones"
              aria-labelledby="opiniones-heading"
              className="space-y-6 border-t border-white/[0.07] pt-8"
            >
              <div className="flex items-baseline justify-between gap-4 border-b border-white/[0.07] pb-4">
                <h2
                  id="opiniones-heading"
                  className="text-2xl font-black tracking-[-0.025em] text-white sm:text-[28px]"
                >
                  Opiniones
                </h2>
                <span className="shrink-0 text-[10.5px] font-semibold uppercase tracking-[0.18em] text-psiko-muted tabular-nums">
                  {reviews.length} {reviews.length === 1 ? "opinión" : "opiniones"}
                </span>
              </div>

              <ReviewForm
                movieId={movie.id}
                isAuthenticated={!!currentUser}
                onReviewAdded={handleReviewAdded}
              />

              {reviews.length === 0 ? (
                <div className="rounded-2xl border border-dashed border-white/[0.08] bg-white/[0.015] px-6 py-10 text-center">
                  <p className="font-serif text-base italic text-slate-300">
                    Todavía no hay opiniones sobre esta película.
                  </p>
                  <p className="mt-1.5 text-xs text-psiko-muted">
                    Sé el primero en compartir tu punto de vista con el club.
                  </p>
                </div>
              ) : (
                <div className="divide-y divide-white/[0.06]">
                  {reviews.map((rev) => (
                    <ReviewCard
                      key={rev.id}
                      review={rev}
                      currentUser={currentUser}
                      editorial
                      onReviewDeleted={handleReviewDeleted}
                      onReviewUpdated={handleReviewUpdated}
                    />
                  ))}
                </div>
              )}
            </section>
          </div>

          {/* Sidebar */}
          <aside className="space-y-6 lg:sticky lg:top-24 lg:self-start">
            <RatingWidget
              movieId={movie.id}
              initialRating={movie.userRating}
              averageRating={movie.averageRating}
              ratingCount={movie.ratingCount}
              distribution={movie.ratingDistribution}
              isAuthenticated={!!currentUser}
              onRatingChanged={handleRatingChanged}
            />

            <section
              aria-labelledby="ficha-heading"
              className="rounded-2xl border border-white/[0.07] bg-white/[0.02] p-5"
            >
              <h2
                id="ficha-heading"
                className="text-base font-bold tracking-[-0.01em] text-white"
              >
                Ficha técnica
              </h2>

              <dl className="mt-4 divide-y divide-white/[0.05] text-xs">
                <div className="flex items-baseline justify-between gap-4 py-2.5 first:pt-0">
                  <dt className="text-psiko-muted">Año de estreno</dt>
                  <dd className="text-right font-semibold tabular-nums text-slate-100">
                    {movie.year}
                  </dd>
                </div>
                <div className="flex items-baseline justify-between gap-4 py-2.5">
                  <dt className="text-psiko-muted">Duración</dt>
                  <dd className="text-right font-semibold tabular-nums text-slate-100">
                    {formatDuration(movie.duration)}
                  </dd>
                </div>
                <div className="flex items-baseline justify-between gap-4 py-2.5">
                  <dt className="text-psiko-muted">País de origen</dt>
                  <dd className="text-right font-semibold text-slate-100">
                    {movie.country || "Internacional"}
                  </dd>
                </div>
                <div className="flex items-baseline justify-between gap-4 py-2.5">
                  <dt className="text-psiko-muted">Dirección</dt>
                  <dd className="text-right font-semibold text-slate-100">
                    {movie.director}
                  </dd>
                </div>
                <div className="flex items-baseline justify-between gap-4 py-2.5">
                  <dt className="text-psiko-muted">Calificaciones</dt>
                  <dd className="text-right font-semibold tabular-nums text-slate-100">
                    {movie.ratingCount}
                  </dd>
                </div>
                <div className="flex items-baseline justify-between gap-4 py-2.5 last:pb-0">
                  <dt className="text-psiko-muted">Opiniones registradas</dt>
                  <dd className="text-right font-semibold tabular-nums text-slate-100">
                    {reviews.length}
                  </dd>
                </div>
              </dl>
            </section>
          </aside>
        </div>
      </div>
    </div>
  );
}
