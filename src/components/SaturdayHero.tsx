"use client";

import React from "react";
import Link from "next/link";
import {
  Film,
  Trophy,
  ArrowRight,
  ArrowUpRight,
  Clock,
  History,
  Check,
} from "lucide-react";
import MoviePoster from "./MoviePoster";
import { MovieItem, SaturdayEventItem } from "@/types";
import { formatDuration } from "@/lib/utils";

interface SaturdayHeroProps {
  event: SaturdayEventItem | null;
  collageMovies?: MovieItem[];
  pastMovies?: PastMovie[];
}

interface PastMovie {
  id: string;
  title: string;
  poster: string;
  year: number;
}

function getDateParts(dateInput: string) {
  const date = new Date(dateInput);
  if (Number.isNaN(date.getTime())) return null;

  const day = new Intl.DateTimeFormat("es-ES", { day: "2-digit" }).format(date);
  const month = new Intl.DateTimeFormat("es-ES", { month: "short" })
    .format(date)
    .replace(".", "")
    .toUpperCase();
  const year = new Intl.DateTimeFormat("es-ES", { year: "numeric" }).format(date);

  return { day, month, year };
}

function TiltedPosterCollage({ movies }: { movies: MovieItem[] }) {
  if (movies.length === 0) return null;

  const [first, second, third] = movies;

  return (
    <div className="relative mx-auto h-[380px] w-[300px] shrink-0 sm:h-[440px] sm:w-[360px]">
      <div className="absolute inset-8 rounded-full bg-indigo-600/20 blur-[80px]" />

      {second && (
        <div className="absolute right-0 top-0 z-10 w-[46%] max-w-[170px] rotate-6 overflow-hidden rounded-2xl border border-white/10 opacity-90 shadow-2xl">
          <MoviePoster
            src={second.poster}
            title={second.title}
            year={second.year}
          />
        </div>
      )}

      <div
        className={`absolute top-6 z-20 w-[54%] max-w-[200px] -rotate-3 overflow-hidden rounded-2xl border-2 border-white/10 shadow-2xl shadow-black/70 ${
          second ? "left-0" : "left-1/2 -translate-x-1/2"
        }`}
      >
        <MoviePoster
          src={first.poster}
          title={first.title}
          year={first.year}
        />
      </div>

      {third && (
        <div className="absolute bottom-0 right-3 z-30 w-[48%] max-w-[180px] -rotate-2 overflow-hidden rounded-2xl border-2 border-amber-500/40 shadow-2xl shadow-black/70">
          <MoviePoster
            src={third.poster}
            title={third.title}
            year={third.year}
          />
        </div>
      )}

      <div className="absolute bottom-6 left-0 z-40 flex items-center gap-2.5 rounded-2xl border border-psiko-border bg-psiko-card/95 px-3 py-2.5 shadow-2xl backdrop-blur-xl">
        <span className="flex h-8 w-8 items-center justify-center rounded-xl border border-amber-500/30 bg-amber-500/15 text-amber-400">
          <Trophy className="h-4 w-4" />
        </span>
        <div>
          <p className="text-[9px] font-bold uppercase tracking-widest text-slate-500">
            Nº1 del club
          </p>
          <p className="max-w-[120px] truncate text-[11px] font-black text-white">
            {first.title}
          </p>
        </div>
      </div>
    </div>
  );
}

function PastMoviesRail({ movies }: { movies: PastMovie[] }) {
  const visible = movies.slice(0, 3);
  if (visible.length === 0) return null;

  const tilts = ["-rotate-6", "rotate-4", "-rotate-3"];

  return (
    <div className="mx-auto w-full max-w-[520px] lg:mx-0 lg:justify-self-end">
      <div className="flex items-center px-2 py-6">
        {visible.map((movie, index) => (
          <Link
            key={movie.id}
            href={`/movies/${movie.id}`}
            aria-label={movie.title}
            className={`group relative w-[205px] shrink-0 transition-all duration-300 ease-out hover:z-40 hover:-translate-y-1 hover:rotate-0 ${
              index > 0 ? "-ml-[60px]" : ""
            } ${tilts[index % tilts.length]}`}
          >
            <div className="overflow-hidden rounded-xl shadow-[0_22px_48px_-16px_rgba(0,0,0,0.95)] ring-1 ring-white/10 transition-all duration-300 group-hover:shadow-[0_28px_54px_-16px_rgba(0,0,0,1)] group-hover:ring-white/30">
              <MoviePoster
                src={movie.poster}
                title={movie.title}
                year={movie.year}
                className="[&_img]:transition-transform [&_img]:duration-500 [&_img]:ease-out group-hover:[&_img]:scale-[1.05]"
              />
            </div>
          </Link>
        ))}
      </div>
    </div>
  );
}

function MoviePosterFeature({ movie }: { movie: MovieItem }) {
  return (
    <div className="relative mx-auto w-full max-w-[280px] lg:mx-0 lg:justify-self-end">
      {/* Ambient light behind the poster */}
      <div aria-hidden="true" className="pointer-events-none absolute -inset-8">
        <div className="absolute right-0 top-6 h-56 w-56 rounded-full bg-indigo-500/20 blur-[70px]" />
        <div className="absolute bottom-4 left-0 h-36 w-36 rounded-full bg-amber-400/10 blur-[60px]" />
      </div>

      <Link
        href={`/movies/${movie.id}`}
        aria-label={`Ver ficha de ${movie.title}`}
        className="group relative z-10 block"
      >
        <div className="relative overflow-hidden rounded-2xl shadow-[0_32px_80px_-24px_rgba(0,0,0,0.95)]">
          <MoviePoster
            src={movie.poster}
            title={movie.title}
            year={movie.year}
            className="[&_img]:transition-transform [&_img]:duration-700 [&_img]:ease-out group-hover:[&_img]:scale-[1.03]"
          />
          <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/45 via-transparent to-transparent opacity-0 transition-opacity duration-300 group-hover:opacity-100" />

          {/* Hover hint */}
          <div className="pointer-events-none absolute inset-x-3 bottom-3 flex justify-end opacity-0 transition-opacity duration-300 group-hover:opacity-100">
            <span className="inline-flex items-center gap-1.5 rounded-md bg-black/70 px-2.5 py-1.5 text-[11px] font-bold text-white ring-1 ring-white/15 backdrop-blur-md">
              Ver ficha <ArrowRight className="h-3 w-3" />
            </span>
          </div>
        </div>
      </Link>
    </div>
  );
}

export default function SaturdayHero({
  event,
  collageMovies = [],
  pastMovies = [],
}: SaturdayHeroProps) {
  const showCollage = collageMovies.length > 0;

  if (!event) {
    return (
      <div className="relative py-4 sm:py-6">
        <div
          className={`grid items-center gap-12 ${
            showCollage ? "lg:grid-cols-[minmax(0,1fr)_360px]" : ""
          }`}
        >
          <div
            className={
              showCollage ? "max-w-xl" : "mx-auto max-w-2xl text-center"
            }
          >
            <div
              className={`flex items-center gap-3.5 ${
                showCollage ? "" : "justify-center"
              }`}
            >
              <span
                aria-hidden="true"
                className="h-px w-9 bg-gradient-to-r from-transparent to-amber-300/70"
              />
              <p className="font-serif text-[17px] italic leading-none text-amber-100/90">
                Sábado de películas
              </p>
              {!showCollage && (
                <span
                  aria-hidden="true"
                  className="h-px w-9 bg-gradient-to-r from-amber-300/70 to-transparent"
                />
              )}
            </div>

            <h2 className="mt-4 text-balance text-4xl font-black leading-[1.05] tracking-[-0.03em] text-white sm:text-5xl">
              ¿Qué veremos el próximo sábado?
            </h2>
            <p className="mt-4 max-w-xl text-pretty text-sm leading-relaxed text-slate-400 sm:text-[15px]">
              Aún no se ha programado el próximo evento de votación. Puedes
              explorar el catálogo de películas o revisar las sesiones
              anteriores.
            </p>
            <div
              className={`mt-7 flex flex-wrap items-center gap-3 ${
                showCollage ? "" : "justify-center"
              }`}
            >
              <Link
                href="/movies"
                className="group inline-flex h-11 items-stretch overflow-hidden rounded-[10px] bg-amber-50 text-psiko-darker shadow-[0_14px_36px_-16px_rgba(234,179,8,0.45)] transition-all duration-300 hover:bg-white hover:shadow-[0_16px_40px_-14px_rgba(234,179,8,0.55)]"
              >
                <span className="flex items-center gap-2.5 pl-5 pr-4 text-[11.5px] font-bold uppercase leading-none tracking-[0.15em]">
                  <Film className="h-3.5 w-3.5" />
                  Explorar catálogo
                </span>
                <span className="flex w-10 items-center justify-center border-l border-dashed border-psiko-darker/30">
                  <ArrowRight className="h-4 w-4 transition-transform duration-300 group-hover:translate-x-0.5" />
                </span>
              </Link>
              <Link
                href="/saturday/history"
                className="group inline-flex h-11 items-center gap-2.5 rounded-[10px] border border-white/[0.12] bg-white/[0.04] pl-4 pr-4 text-[13px] font-semibold text-slate-100 backdrop-blur-sm transition-colors duration-300 hover:border-amber-200/40 hover:bg-white/[0.07]"
              >
                <History className="h-4 w-4 text-amber-200/90 transition-colors duration-300 group-hover:text-amber-100" />
                <span>Ver historial de sábados</span>
                <ArrowUpRight className="h-3.5 w-3.5 text-slate-500 transition-all duration-300 group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-slate-200" />
              </Link>
            </div>
          </div>

          {showCollage && <TiltedPosterCollage movies={collageMovies} />}
        </div>
      </div>
    );
  }

  const winner = event.winnerMovie || null;
  const isConfirmed = event.status === "FINISHED" && !!winner;
  const isVoting = event.status === "VOTING";
  const dateParts = getDateParts(event.date);

  const dateLabel =
    event.status === "FINISHED"
      ? winner
        ? "Elegida el"
        : "Finalizada el"
      : isVoting
      ? "Abierta el"
      : "Programada el";

  const statusInfo =
    event.status === "FINISHED"
      ? winner
        ? {
            label: "Película confirmada",
            tone: "border-emerald-300/35 bg-emerald-400/[0.07] text-emerald-200/95",
            icon: <Check className="h-3 w-3 stroke-[3]" />,
          }
        : {
            label: "Sesión finalizada",
            tone: "border-slate-400/30 bg-slate-400/[0.06] text-slate-300",
            icon: <Check className="h-3 w-3 stroke-[3]" />,
          }
      : {
          label: "Función programada",
          tone: "border-sky-300/35 bg-sky-400/[0.07] text-sky-200/95",
          icon: <Clock className="h-3 w-3" />,
        };

  const backdropSrc =
    winner?.backdrop ||
    event.candidates?.[0]?.movie?.backdrop ||
    winner?.poster ||
    null;

  const emptyHeading =
    event.status === "FINISHED"
      ? "Sesión finalizada"
      : "¿Qué veremos este sábado?";

  const emptyDescription =
    event.status === "FINISHED"
      ? "La sesión de este sábado ha concluido. Revisa el historial para consultar las películas y votaciones anteriores."
      : isVoting
      ? "Es hora de decidir nuestra próxima película. Revisa las candidatas propuestas por el grupo y deja tu voto."
      : "La próxima sesión ya está programada. Cuando se abra la votación podrás elegir entre las candidatas del grupo.";

  return (
    <div className="relative overflow-hidden rounded-[28px] bg-psiko-card shadow-2xl shadow-black/40">
      {/* Backdrop */}
      {backdropSrc && (
        <div className="pointer-events-none absolute inset-0 z-0 overflow-hidden">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={backdropSrc}
            alt=""
            aria-hidden="true"
            className="h-full w-full scale-105 object-cover object-center opacity-35"
          />
          <div className="absolute inset-0 bg-gradient-to-r from-psiko-darker via-psiko-darker/90 to-psiko-darker/55" />
          <div className="absolute inset-0 bg-gradient-to-t from-psiko-darker via-psiko-darker/10 to-psiko-darker/45" />
        </div>
      )}

      <div className="relative z-10 p-6 sm:p-10 lg:px-12 lg:py-11">
        <div
          className={`grid gap-10 lg:items-center xl:gap-14 ${
            isConfirmed && winner
              ? "lg:grid-cols-[minmax(0,1fr)_300px]"
              : "lg:grid-cols-[minmax(0,1fr)_520px]"
          }`}
        >
          {/* Left column: event info */}
          <div className="min-w-0">
            {/* Dateline + status stamp (hidden while voting) */}
            {!isVoting && (
              <div className="flex flex-wrap items-center gap-x-5 gap-y-3">
                {dateParts && (
                  <div className="flex items-baseline gap-2.5">
                    <span className="text-[9px] font-semibold uppercase tracking-[0.28em] text-slate-500">
                      {dateLabel}
                    </span>
                    <span className="text-[15px] font-bold uppercase leading-none tracking-[0.2em] text-white tabular-nums">
                      {dateParts.day}{" "}
                      <span className="text-slate-300">{dateParts.month}</span>{" "}
                      <span className="text-slate-500">{dateParts.year}</span>
                    </span>
                  </div>
                )}

                <span className="hidden h-4 w-px bg-white/10 sm:block" />

                <span
                  className={`inline-flex -rotate-[1.5deg] items-center gap-2 rounded-[4px] border px-3 py-1.5 text-[9.5px] font-bold uppercase tracking-[0.24em] shadow-[inset_0_0_0_2px_rgba(8,9,17,0.55)] ${statusInfo.tone}`}
                >
                  {statusInfo.icon}
                  {statusInfo.label}
                </span>
              </div>
            )}

            {/* Overline */}
            {isConfirmed && (
              <div className="mt-8 flex items-center gap-3.5">
                <span
                  aria-hidden="true"
                  className="h-px w-10 bg-gradient-to-r from-transparent via-amber-300/70 to-amber-300/80"
                />
                <p className="font-serif text-[17px] italic leading-none tracking-[0.01em] text-amber-100/90">
                  Este sábado veremos
                </p>
              </div>
            )}

            {isConfirmed && winner ? (
              <>
                <h1 className="mt-4 text-balance text-4xl font-black leading-[1.03] tracking-[-0.03em] text-white sm:text-5xl xl:text-[56px]">
                  {winner.title}
                </h1>

                {winner.originalTitle &&
                  winner.originalTitle !== winner.title && (
                    <p className="mt-2.5 font-serif text-[15px] italic text-slate-400">
                      {winner.originalTitle}
                    </p>
                  )}

                <div className="mt-5 flex flex-wrap items-center gap-x-3 gap-y-1.5 text-[13px] text-slate-400">
                  {winner.genres.slice(0, 2).map((g, i) => (
                    <React.Fragment key={g.id}>
                      {i > 0 && <span className="text-slate-600">/</span>}
                      <span className="font-semibold text-slate-200">
                        {g.name}
                      </span>
                    </React.Fragment>
                  ))}
                  {winner.genres.length > 0 && (
                    <span className="text-slate-600">/</span>
                  )}
                  <span className="tabular-nums">{winner.year}</span>
                  <span className="text-slate-600">/</span>
                  <span className="tabular-nums">
                    {formatDuration(winner.duration)}
                  </span>
                  {winner.director && (
                    <>
                      <span className="text-slate-600">/</span>
                      <span>
                        Dir.{" "}
                        <span className="font-medium text-slate-200">
                          {winner.director}
                        </span>
                      </span>
                    </>
                  )}
                </div>

                <p className="mt-5 line-clamp-3 max-w-2xl text-pretty text-sm leading-relaxed text-slate-300/85 sm:text-[15px]">
                  {winner.description}
                </p>
              </>
            ) : (
              <>
                <h1 className="mt-4 text-balance text-4xl font-black leading-[1.05] tracking-[-0.03em] text-white sm:text-5xl">
                  {emptyHeading}
                </h1>
                <p className="mt-4 max-w-xl text-pretty text-sm leading-relaxed text-slate-300/85 sm:text-[15px]">
                  {emptyDescription}
                </p>
              </>
            )}

            {/* Call to action buttons */}
            <div className="mt-8 flex flex-wrap items-center gap-x-6 gap-y-4">
              <Link
                href="/saturday"
                className="group inline-flex h-11 items-stretch overflow-hidden rounded-[10px] bg-amber-50 text-psiko-darker shadow-[0_14px_36px_-16px_rgba(234,179,8,0.55)] transition-all duration-300 hover:bg-white hover:shadow-[0_16px_40px_-14px_rgba(234,179,8,0.65)]"
              >
                <span className="flex items-center pl-5 pr-4 text-[11.5px] font-bold uppercase leading-none tracking-[0.15em]">
                  {isVoting ? "Ver candidatas y votar" : "Detalle del sábado"}
                </span>
                <span className="flex w-10 items-center justify-center border-l border-dashed border-psiko-darker/30">
                  <ArrowRight className="h-4 w-4 transition-transform duration-300 group-hover:translate-x-0.5" />
                </span>
              </Link>

              {isConfirmed && winner && (
                <Link
                  href={`/movies/${winner.id}`}
                  className="group inline-flex h-11 items-center gap-2.5 rounded-[10px] border border-white/[0.12] bg-white/[0.04] pl-4 pr-4 text-[13px] font-semibold text-slate-100 backdrop-blur-sm transition-colors duration-300 hover:border-amber-200/40 hover:bg-white/[0.07]"
                >
                  <Film className="h-4 w-4 text-amber-200/90 transition-colors duration-300 group-hover:text-amber-100" />
                  <span>Ver ficha de la película</span>
                  <ArrowUpRight className="h-3.5 w-3.5 text-slate-500 transition-all duration-300 group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-slate-200" />
                </Link>
              )}

              <Link
                href="/saturday/history"
                className="group inline-flex h-11 items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.18em] text-slate-400 transition-colors duration-300 hover:text-slate-100"
              >
                <History className="h-3.5 w-3.5 text-slate-500 transition-colors duration-300 group-hover:text-amber-200/90" />
                <span className="relative">
                  Historial de sábados
                  <span className="absolute -bottom-1.5 left-0 h-px w-full origin-left scale-x-0 bg-amber-200/70 transition-transform duration-300 group-hover:scale-x-100" />
                </span>
              </Link>
            </div>
          </div>

          {/* Right column: confirmed poster or past picks */}
          {isConfirmed && winner ? (
            <MoviePosterFeature movie={winner} />
          ) : (
            <PastMoviesRail movies={pastMovies} />
          )}
        </div>
      </div>
    </div>
  );
}
