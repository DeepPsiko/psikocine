import React from "react";
import Link from "next/link";
import { Star, Clock, Heart, BookmarkCheck, ArrowRight } from "lucide-react";
import MoviePoster from "./MoviePoster";
import type { MovieItem } from "@/types";
import { formatDuration } from "@/lib/utils";

export type MovieCardData = Pick<
  MovieItem,
  | "id"
  | "title"
  | "year"
  | "poster"
  | "duration"
  | "genres"
  | "averageRating"
  | "ratingCount"
  | "isFavorite"
  | "isWatched"
>;

interface MovieCardProps {
  movie: MovieCardData;
}

export default function MovieCard({ movie }: MovieCardProps) {
  const mainGenre = movie.genres?.[0]?.name || "Película";
  const hasRating = movie.averageRating > 0;

  return (
    <Link href={`/movies/${movie.id}`} className="group flex flex-col">
      {/* Poster */}
      <div className="relative overflow-hidden rounded-2xl bg-slate-900 shadow-[0_18px_45px_-20px_rgba(0,0,0,0.95)] ring-1 ring-white/[0.06] transition-all duration-300 ease-out group-hover:-translate-y-1 group-hover:shadow-[0_26px_55px_-20px_rgba(0,0,0,1)] group-hover:ring-white/[0.14]">
        <MoviePoster
          src={movie.poster}
          title={movie.title}
          year={movie.year}
          className="[&_img]:transition-transform [&_img]:duration-500 [&_img]:ease-out group-hover:[&_img]:scale-[1.04]"
        />

        {/* Rating badge */}
        <div className="absolute right-2.5 top-2.5 flex items-center gap-1 rounded-lg bg-black/65 px-2 py-1 text-[11px] font-bold text-white backdrop-blur-md ring-1 ring-white/10">
          <Star
            className={`h-3 w-3 ${
              hasRating ? "fill-amber-400 text-amber-400" : "text-psiko-muted"
            }`}
          />
          <span className="tabular-nums">
            {hasRating ? movie.averageRating.toFixed(1) : "—"}
          </span>
        </div>

        {/* User status badges */}
        {(movie.isFavorite || movie.isWatched) && (
          <div className="absolute left-2.5 top-2.5 flex flex-col gap-1.5">
            {movie.isFavorite && (
              <span
                title="Favorita"
                className="flex h-6 w-6 items-center justify-center rounded-full bg-black/65 text-rose-400 ring-1 ring-white/10 backdrop-blur-md"
              >
                <Heart className="h-3 w-3 fill-rose-400" />
              </span>
            )}
            {movie.isWatched && (
              <span
                title="Vista"
                className="flex h-6 w-6 items-center justify-center rounded-full bg-black/65 text-emerald-400 ring-1 ring-white/10 backdrop-blur-md"
              >
                <BookmarkCheck className="h-3 w-3" />
              </span>
            )}
          </div>
        )}

        {/* Hover gradient + hint */}
        <div className="pointer-events-none absolute inset-0 flex items-end bg-gradient-to-t from-black/60 via-transparent to-transparent p-2.5 opacity-0 transition-opacity duration-300 group-hover:opacity-100">
          <span className="inline-flex items-center gap-1 rounded-md bg-black/60 px-2 py-1 text-[9.5px] font-bold uppercase tracking-[0.15em] text-amber-50 ring-1 ring-white/10 backdrop-blur-sm">
            Ver ficha
            <ArrowRight className="h-3 w-3" />
          </span>
        </div>
      </div>

      {/* Info */}
      <div className="mt-3 flex flex-1 flex-col px-0.5">
        <div className="flex items-center justify-between gap-2 text-[10px] font-semibold uppercase tracking-[0.16em]">
          <span className="truncate text-indigo-400">{mainGenre}</span>
          <span className="shrink-0 text-psiko-muted tabular-nums">
            {movie.year}
          </span>
        </div>

        <h3 className="mt-1.5 line-clamp-2 min-h-[2.5em] text-[14.5px] font-bold leading-[1.25] tracking-[-0.01em] text-white transition-colors duration-200 group-hover:text-amber-50">
          {movie.title}
        </h3>

        <div className="mt-2 flex items-center justify-between gap-2 text-[11px] font-medium text-psiko-muted">
          <span className="flex items-center gap-1 tabular-nums">
            <Clock className="h-3 w-3 text-psiko-muted" />
            {movie.duration > 0 ? formatDuration(movie.duration) : "—"}
          </span>
          <span className="tabular-nums">
            {movie.ratingCount > 0
              ? `${movie.ratingCount} ${
                  movie.ratingCount === 1 ? "voto" : "votos"
                }`
              : "Sin votos"}
          </span>
        </div>
      </div>
    </Link>
  );
}
