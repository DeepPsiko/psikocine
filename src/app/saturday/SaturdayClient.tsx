"use client";

import React, { useState } from "react";
import Link from "next/link";
import Image from "next/image";
import {
  Plus,
  Film,
  Check,
  History,
  Star,
  ArrowRight,
  ArrowUpRight,
} from "lucide-react";
import ProposeMovieModal from "@/components/ProposeMovieModal";
import MoviePoster from "@/components/MoviePoster";
import { useToast } from "@/components/Toast";
import { SaturdayEventItem, SafeUser } from "@/types";
import { formatDuration } from "@/lib/utils";

interface SaturdayClientProps {
  initialEvent: SaturdayEventItem | null;
  currentUser: SafeUser | null;
}

export default function SaturdayClient({
  initialEvent,
  currentUser,
}: SaturdayClientProps) {
  const { toast } = useToast();
  const [event, setEvent] = useState<SaturdayEventItem | null>(initialEvent);
  const [isProposeOpen, setIsProposeOpen] = useState(false);
  const [votingCandidateId, setVotingCandidateId] = useState<string | null>(null);

  const fetchEvent = async () => {
    try {
      const res = await fetch("/api/saturday");
      if (res.ok) {
        const data = await res.json();
        setEvent(data.event);
      }
    } catch {
      // Ignored
    }
  };

  const handleVote = async (candidateId: string) => {
    if (!currentUser) {
      toast("Debes iniciar sesión para votar", "error");
      return;
    }
    if (!event) return;

    try {
      setVotingCandidateId(candidateId);
      const res = await fetch("/api/saturday/vote", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          saturdayId: event.id,
          candidateId,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        toast(data.error || "Error al votar", "error");
        return;
      }

      toast(data.message || "¡Tu voto ha sido registrado!", "success");
      await fetchEvent();
    } catch {
      toast("Error al registrar voto", "error");
    } finally {
      setVotingCandidateId(null);
    }
  };

  if (!event) {
    return (
      <div className="mx-auto flex max-w-4xl flex-col items-center px-4 py-20 text-center">
        <h1 className="text-balance text-4xl font-black leading-[1.05] tracking-[-0.03em] text-white sm:text-5xl">
          No hay función programada
        </h1>
        <p className="mt-4 max-w-md text-pretty text-sm leading-relaxed text-slate-400">
          Actualmente no hay ninguna votación activa programada para el próximo
          sábado. Puedes explorar el catálogo o revisar las sesiones anteriores.
        </p>

        <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
          <Link
            href="/movies"
            className="group inline-flex h-11 items-stretch overflow-hidden rounded-[10px] bg-amber-50 text-psiko-darker shadow-[0_14px_36px_-16px_rgba(234,179,8,0.45)] transition-all duration-300 hover:bg-white"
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
            className="group inline-flex h-11 items-center gap-2.5 rounded-[10px] border border-white/[0.12] bg-white/[0.04] px-4 text-[13px] font-semibold text-slate-100 transition-colors duration-300 hover:border-indigo-400/40 hover:bg-white/[0.07]"
          >
            <History className="h-4 w-4 text-indigo-300" />
            <span>Ver historial</span>
            <ArrowUpRight className="h-3.5 w-3.5 text-psiko-muted transition-all duration-300 group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-slate-200" />
          </Link>
        </div>
      </div>
    );
  }

  const isVotingActive = event.status === "VOTING";
  const isFinished = event.status === "FINISHED" && event.winnerMovie;
  const isDirectSelection =
    isFinished &&
    event.candidates.length === 0 &&
    event.totalVotes === 0;

  const winner = event.winnerMovie;

  return (
    <div className="mx-auto max-w-5xl space-y-12 px-4 py-8 sm:px-6 lg:px-8">
      {/* Header actions */}
      <div className="flex flex-wrap items-center justify-end gap-3 border-b border-white/[0.07] pb-6">
        <h1 className="sr-only">{event.title}</h1>
        <Link
          href="/saturday/history"
          className="inline-flex h-10 items-center gap-2 rounded-[10px] border border-white/[0.1] bg-white/[0.03] px-4 text-[11px] font-bold uppercase tracking-[0.12em] text-slate-300 transition-colors hover:border-white/20 hover:text-white"
        >
          <History className="h-3.5 w-3.5" /> Historial
        </Link>

        {isVotingActive && (
          <button
            onClick={() => {
              if (!currentUser) {
                toast("Inicia sesión para proponer películas", "error");
                return;
              }
              setIsProposeOpen(true);
            }}
            className="inline-flex h-10 items-center gap-2 rounded-[10px] bg-indigo-500 px-4 text-[11px] font-bold uppercase tracking-[0.12em] text-white shadow-[0_14px_36px_-16px_rgba(99,102,241,0.55)] transition-all hover:bg-indigo-400"
          >
            <Plus className="h-3.5 w-3.5" /> Proponer película
          </button>
        )}
      </div>

      {/* WINNER SHOWCASE (When event is finished) */}
      {isFinished && winner && (
        <section className="relative">
          {winner.backdrop && (
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -inset-x-4 -inset-y-10 -z-10 overflow-hidden sm:-inset-x-6 lg:-inset-x-8"
            >
              <Image
                src={winner.backdrop}
                alt=""
                fill
                priority
                sizes="100vw"
                className="object-cover opacity-[0.16]"
              />
              <div className="absolute inset-0 bg-gradient-to-r from-psiko-dark via-psiko-dark/80 to-psiko-dark/20" />
              <div className="absolute inset-0 bg-gradient-to-t from-psiko-dark via-transparent to-psiko-dark" />
            </div>
          )}

          <div className="flex flex-col items-center gap-8 md:flex-row md:items-center md:gap-12">
            <Link
              href={`/movies/${winner.id}`}
              tabIndex={-1}
              aria-hidden="true"
              className="group relative w-44 shrink-0 sm:w-52 lg:w-56"
            >
              <div className="overflow-hidden rounded-2xl shadow-[0_32px_80px_-24px_rgba(0,0,0,0.95)] ring-1 ring-white/10 transition-all duration-300 group-hover:ring-indigo-400/40">
                <MoviePoster
                  src={winner.poster}
                  title={winner.title}
                  year={winner.year}
                  priority
                  sizes="(min-width: 1024px) 224px, (min-width: 640px) 208px, 176px"
                  className="[&_img]:transition-transform [&_img]:duration-700 [&_img]:ease-out group-hover:[&_img]:scale-[1.03]"
                />
              </div>
            </Link>

            <div className="min-w-0 flex-1 text-center md:text-left">
              <h2 className="text-balance text-4xl font-black leading-[1.03] tracking-[-0.03em] text-white sm:text-5xl">
                {winner.title}
              </h2>

              <div className="mt-4 flex flex-wrap items-center justify-center gap-x-3 gap-y-1.5 text-[13px] text-slate-400 md:justify-start">
                {winner.genres.slice(0, 2).map((g, i) => (
                  <React.Fragment key={g.id}>
                    {i > 0 && <span className="text-psiko-muted">/</span>}
                    <span className="font-semibold text-slate-200">
                      {g.name}
                    </span>
                  </React.Fragment>
                ))}
                {winner.genres.length > 0 && (
                  <span className="text-psiko-muted">/</span>
                )}
                <span className="tabular-nums">{winner.year}</span>
                <span className="text-psiko-muted">/</span>
                <span className="tabular-nums">
                  {formatDuration(winner.duration)}
                </span>
                {winner.director && (
                  <>
                    <span className="text-psiko-muted">/</span>
                    <span>
                      Dir.{" "}
                      <span className="font-medium text-slate-200">
                        {winner.director}
                      </span>
                    </span>
                  </>
                )}
              </div>

              <p className="mt-4 line-clamp-3 max-w-2xl text-pretty text-sm leading-relaxed text-slate-300/85">
                {winner.description}
              </p>

              <div className="mt-6 flex flex-wrap items-center justify-center gap-x-6 gap-y-4 md:justify-start">
                <Link
                  href={`/movies/${winner.id}`}
                  className="group inline-flex h-11 items-stretch overflow-hidden rounded-[10px] bg-amber-50 text-psiko-darker shadow-[0_14px_36px_-16px_rgba(234,179,8,0.45)] transition-all duration-300 hover:bg-white"
                >
                  <span className="flex items-center px-5 text-[11.5px] font-bold uppercase leading-none tracking-[0.15em]">
                    Ver ficha y opiniones
                  </span>
                  <span className="flex w-10 items-center justify-center border-l border-dashed border-psiko-darker/30">
                    <ArrowRight className="h-4 w-4 transition-transform duration-300 group-hover:translate-x-0.5" />
                  </span>
                </Link>

                <div className="flex items-center gap-2">
                  <Star
                    className={`h-4 w-4 ${
                      winner.averageRating > 0
                        ? "fill-indigo-300 text-indigo-300"
                        : "text-psiko-muted"
                    }`}
                  />
                  <span className="text-sm font-black tabular-nums text-white">
                    {winner.averageRating > 0
                      ? winner.averageRating.toFixed(1)
                      : "—"}
                  </span>
                  <span className="text-[11px] text-psiko-muted">
                    / 5 ·{" "}
                    {winner.ratingCount > 0
                      ? `${winner.ratingCount} ${
                          winner.ratingCount === 1 ? "voto" : "votos"
                        }`
                      : "sin votos"}
                  </span>
                </div>
              </div>
            </div>
          </div>
        </section>
      )}

      {/* Candidates List with Voting Progress Bars */}
      {!isDirectSelection && (
        <div className="space-y-6">
          <div className="border-b border-white/[0.07] pb-4">
            <h2 className="text-2xl font-black tracking-[-0.025em] text-white sm:text-[28px]">
              Películas candidatas{" "}
              <span className="text-psiko-muted">({event.candidates.length})</span>
            </h2>
          </div>

          {event.candidates.length === 0 ? (
            <div className="flex flex-col items-center rounded-3xl border border-white/[0.07] bg-white/[0.02] p-12 text-center">
              <Film className="mx-auto h-10 w-10 text-psiko-muted" />
              <h3 className="mt-3 text-base font-bold text-white">
                Aún no hay candidatas propuestas
              </h3>
              <p className="mx-auto mt-1.5 max-w-sm text-xs leading-relaxed text-psiko-muted">
                Sé el primero en proponer una película del catálogo para la
                votación de este sábado.
              </p>
              {isVotingActive && (
                <button
                  onClick={() => setIsProposeOpen(true)}
                  className="mt-5 inline-flex h-10 items-center gap-2 rounded-[10px] bg-indigo-500 px-4 text-[11px] font-bold uppercase tracking-[0.12em] text-white transition-colors hover:bg-indigo-400"
                >
                  <Plus className="h-3.5 w-3.5" /> Proponer primera película
                </button>
              )}
            </div>
          ) : (
            <div>
              {event.candidates.map((cand) => {
                const isUserVote = event.userVotedCandidateId === cand.id;

                return (
                  <div
                    key={cand.id}
                    className="group border-b border-white/[0.05] py-5"
                  >
                    <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
                      {/* Left: rank + poster + title */}
                      <div className="flex min-w-0 items-center gap-4">
                        <span className="w-7 shrink-0 text-center font-mono text-[11px] tabular-nums text-psiko-muted">
                          {String(cand.rank).padStart(2, "0")}
                        </span>

                        <Link
                          href={`/movies/${cand.movie.id}`}
                          tabIndex={-1}
                          aria-hidden="true"
                          className="shrink-0 overflow-hidden rounded-lg ring-1 ring-white/10 transition-all duration-300 hover:ring-indigo-400/40"
                        >
                          <MoviePoster
                            src={cand.movie.poster}
                            title={cand.movie.title}
                            year={cand.movie.year}
                            sizes="(min-width: 640px) 64px, 56px"
                            className="[&_img]:transition-transform [&_img]:duration-500 group-hover:[&_img]:scale-[1.02]"
                          />
                        </Link>

                        <div className="min-w-0">
                          <Link
                            href={`/movies/${cand.movie.id}`}
                            className="block truncate text-base font-bold text-white transition-colors hover:text-indigo-200 sm:text-lg"
                          >
                            {cand.movie.title}
                          </Link>
                          <p className="mt-0.5 text-xs text-psiko-muted">
                            {cand.movie.year} · Dir. {cand.movie.director}
                          </p>
                          <p className="mt-1 flex items-center gap-1 text-[11px] text-psiko-muted">
                            Propuesta por{" "}
                            <span className="text-slate-400">
                              @{cand.proposedBy.username}
                            </span>
                          </p>
                        </div>
                      </div>

                      {/* Right: vote counts and action */}
                      <div className="flex items-center justify-between gap-5 pl-11 sm:justify-end sm:pl-0">
                        <div className="flex items-baseline gap-2 text-sm">
                          <span className="font-black tabular-nums text-white">
                            {cand.votesCount}
                          </span>
                          <span className="text-xs text-psiko-muted">
                            {cand.votesCount === 1 ? "voto" : "votos"}
                          </span>
                          <span className="mx-0.5 h-3 w-px bg-white/10" />
                          <span className="text-xs font-semibold tabular-nums text-slate-400">
                            {cand.percentage}%
                          </span>
                        </div>

                        {isVotingActive && (
                          <button
                            onClick={() => handleVote(cand.id)}
                            disabled={votingCandidateId === cand.id}
                            className={`flex h-9 items-center gap-1.5 rounded-[10px] border px-4 text-[11px] font-bold uppercase tracking-[0.12em] transition-colors ${
                              isUserVote
                                ? "border-white/20 bg-white/[0.08] text-white"
                                : "border-white/[0.1] bg-white/[0.03] text-slate-200 hover:border-white/25 hover:text-white"
                            }`}
                          >
                            {isUserVote ? (
                              <>
                                <Check className="h-3.5 w-3.5" />
                                <span>Votada</span>
                              </>
                            ) : (
                              <span>Votar</span>
                            )}
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* Propose Movie Modal */}
      <ProposeMovieModal
        saturdayId={event.id}
        isOpen={isProposeOpen}
        onClose={() => setIsProposeOpen(false)}
        onCandidateAdded={fetchEvent}
        existingMovieIds={event.candidates.map((c) => c.movieId)}
      />
    </div>
  );
}
